import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { applySecurityHeaders } from "@/lib/security/env-guard";
import { sanitizeText } from "@/lib/security/sanitizer";

// ─── In-Memory Multi-Image Cache ────────────────────────────────────────────
const imageCache = new Map<string, { urls: string[]; timestamp: number }>();
const CACHE_TTL = 24 * 60 * 60 * 1000;

function getCachedUrls(key: string): string[] | null {
  const entry = imageCache.get(key);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) return entry.urls;
  imageCache.delete(key);
  return null;
}

function setCachedUrls(key: string, urls: string[]) {
  if (urls.length > 0) {
    imageCache.set(key, { urls, timestamp: Date.now() });
  }
}

// ─── Source 1: Wikipedia REST API ───────────────────────────────────────────
async function searchWikipedia(query: string): Promise<string[]> {
  const urls: string[] = [];
  try {
    const slug = query.trim().replace(/\s+/g, "_");
    const res = await fetch(
      "https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(slug),
      {
        headers: { "User-Agent": "MedAssistAI/2.0 (Educational Medical App)" },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.originalimage?.source) urls.push(data.originalimage.source);
      if (data.thumbnail?.source && data.thumbnail.source !== data.originalimage?.source) {
        urls.push(data.thumbnail.source);
      }
    }
  } catch { /* skip */ }
  return urls;
}

// ─── Source 2: Wikipedia Page Images (multiple images from article) ─────────
async function searchWikipediaImages(query: string): Promise<string[]> {
  const urls: string[] = [];
  try {
    const slug = query.trim().replace(/\s+/g, "_");
    const apiUrl =
      "https://en.wikipedia.org/w/api.php?action=query&titles=" +
      encodeURIComponent(slug) +
      "&prop=images&imlimit=10&format=json";

    const res = await fetch(apiUrl, {
      headers: { "User-Agent": "MedAssistAI/2.0 (Educational Medical App)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return urls;
    const data = await res.json();
    const pages = data.query?.pages;
    if (!pages) return urls;

    const imageNames: string[] = [];
    for (const pid of Object.keys(pages)) {
      const imgs = pages[pid]?.images;
      if (imgs) {
        for (const img of imgs) {
          const title: string = img.title || "";
          if (/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(title) && !/commons-logo|wiki|flag|icon/i.test(title)) {
            imageNames.push(title);
          }
        }
      }
    }

    // Fetch actual URLs for each image (up to 6)
    const batch = imageNames.slice(0, 6);
    if (batch.length === 0) return urls;

    const infoUrl =
      "https://en.wikipedia.org/w/api.php?action=query&titles=" +
      batch.map(encodeURIComponent).join("|") +
      "&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json";

    const infoRes = await fetch(infoUrl, {
      headers: { "User-Agent": "MedAssistAI/2.0 (Educational Medical App)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!infoRes.ok) return urls;
    const infoData = await infoRes.json();
    const infoPages = infoData.query?.pages;
    if (!infoPages) return urls;

    for (const pid of Object.keys(infoPages)) {
      const info = infoPages[pid]?.imageinfo?.[0];
      if (info) {
        urls.push(info.thumburl || info.url);
      }
    }
  } catch { /* skip */ }
  return urls;
}

// ─── Source 3: Wikimedia Commons Search ─────────────────────────────────────
async function searchWikimediaCommons(query: string): Promise<string[]> {
  const urls: string[] = [];
  try {
    const url =
      "https://commons.wikimedia.org/w/api.php?action=query&generator=search" +
      "&gsrsearch=" + encodeURIComponent(query + " medical") +
      "&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime" +
      "&iiurlwidth=800&format=json";

    const res = await fetch(url, {
      headers: { "User-Agent": "MedAssistAI/2.0 (Educational Medical App)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return urls;
    const data = await res.json();
    const pages = data.query?.pages;
    if (!pages) return urls;

    for (const pageId of Object.keys(pages)) {
      const info = pages[pageId]?.imageinfo?.[0];
      if (info && info.mime?.startsWith("image/")) {
        urls.push(info.thumburl || info.url);
      }
    }
  } catch { /* skip */ }
  return urls;
}

// ─── Source 4: OpenVerse Creative Commons ───────────────────────────────────
async function searchOpenVerse(query: string): Promise<string[]> {
  const urls: string[] = [];
  try {
    const url =
      "https://api.openverse.org/v1/images/?q=" +
      encodeURIComponent(query + " medical") +
      "&license_type=commercial&page_size=6";

    const res = await fetch(url, {
      headers: { "User-Agent": "MedAssistAI/2.0 (Educational Medical App)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return urls;
    const data = await res.json();
    if (data.results) {
      for (const r of data.results) {
        if (r.url) urls.push(r.url);
        else if (r.thumbnail) urls.push(r.thumbnail);
      }
    }
  } catch { /* skip */ }
  return urls;
}

// ─── Collect All Images ────────────────────────────────────────────────────
async function collectAllImages(query: string): Promise<string[]> {
  const cached = getCachedUrls(query.toLowerCase());
  if (cached && cached.length > 0) return cached;

  const [wiki1, wiki2, commons, openverse] = await Promise.allSettled([
    searchWikipedia(query),
    searchWikipediaImages(query),
    searchWikimediaCommons(query),
    searchOpenVerse(query),
  ]);

  const all: string[] = [];
  const seen = new Set<string>();

  for (const result of [wiki1, wiki2, commons, openverse]) {
    if (result.status === "fulfilled") {
      for (const u of result.value) {
        if (!seen.has(u)) {
          seen.add(u);
          all.push(u);
        }
      }
    }
  }

  setCachedUrls(query.toLowerCase(), all);
  return all;
}

// ─── Proxy Image ───────────────────────────────────────────────────────────
async function proxyImage(imageUrl: string, totalVariants: number): Promise<Response | null> {
  try {
    const res = await fetch(imageUrl, {
      headers: { "User-Agent": "MedAssistAI/2.0 (Educational Medical App)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const buffer = await res.arrayBuffer();
    return new Response(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Image-Source": "multi-source-search",
        "X-Total-Variants": totalVariants.toString(),
      },
    });
  } catch {
    return null;
  }
}

// ─── Main Handler ──────────────────────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rateCheck = checkRateLimit(clientIp, 50, 60 * 1000);
    if (!rateCheck.allowed) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 })
      );
    }

    const { searchParams } = new URL(req.url);
    const rawPrompt = searchParams.get("prompt") || "medical condition";
    const variant = parseInt(searchParams.get("variant") || "0", 10);
    const cleanPrompt = sanitizeText(rawPrompt).trim();

    const allImages = await collectAllImages(cleanPrompt);

    if (allImages.length > 0) {
      // Pick image based on variant number (cycles through all results)
      const index = Math.abs(variant) % allImages.length;
      const proxied = await proxyImage(allImages[index], allImages.length);
      if (proxied) return proxied;

      // If proxy of chosen index failed, try next ones
      for (let i = 1; i < allImages.length; i++) {
        const next = (index + i) % allImages.length;
        const fallbackProxy = await proxyImage(allImages[next], allImages.length);
        if (fallbackProxy) return fallbackProxy;
      }
    }

    // SVG fallback
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 350" width="600" height="350">
      <rect width="600" height="350" fill="#0f172a" rx="16"/>
      <circle cx="300" cy="130" r="45" fill="none" stroke="#3b82f6" stroke-width="2"/>
      <text x="300" y="140" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#3b82f6">🔬</text>
      <text x="300" y="215" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="#e2e8f0">${cleanPrompt}</text>
      <text x="300" y="250" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#64748b">Real image unavailable — refer to medical references</text>
    </svg>`;

    return new Response(svg, {
      headers: { 
        "Content-Type": "image/svg+xml", 
        "Cache-Control": "public, max-age=3600",
        "X-Total-Variants": "1"
      },
    });
  } catch (error) {
    console.error("[Medical Image Error]:", error);
    return applySecurityHeaders(
      NextResponse.json({ error: "Image generation failed" }, { status: 500 })
    );
  }
}
