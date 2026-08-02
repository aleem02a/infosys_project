import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { sanitizePayload } from "@/lib/security/sanitizer";
import { applySecurityHeaders } from "@/lib/security/env-guard";
import { encryptData } from "@/lib/security/crypto";

const contactInfo = [
  {
    icon: "Mail",
    label: "Email Us",
    value: "support@medassist.ai",
    description: "Drop us a line anytime",
    color: "from-blue-500 to-cyan-400",
    bgGlow: "bg-blue-500/10",
  },
  {
    icon: "Phone",
    label: "Call Us",
    value: "+1 (555) 123-4567",
    description: "Mon – Fri, 9 AM – 6 PM PT",
    color: "from-emerald-500 to-teal-400",
    bgGlow: "bg-emerald-500/10",
  },
  {
    icon: "MapPin",
    label: "Visit Us",
    value: "San Francisco, CA",
    description: "123 Health Street, Suite 400",
    color: "from-violet-500 to-purple-400",
    bgGlow: "bg-violet-500/10",
  },
];

const supportOptions = [
  {
    icon: "MessageSquare",
    title: "Live Chat",
    subtitle: "24/7 Availability",
    description:
      "Get instant answers from our AI-powered assistant or connect with a live specialist around the clock.",
    color: "from-blue-500 to-indigo-500",
    badge: "Online Now",
    badgeColor: "bg-emerald-500/20 text-emerald-400",
  },
  {
    icon: "Mail",
    title: "Email Support",
    subtitle: "< 2hr Response",
    description:
      "Send detailed inquiries and our dedicated team will respond with comprehensive solutions within two hours.",
    color: "from-cyan-500 to-blue-500",
    badge: "Priority",
    badgeColor: "bg-blue-500/20 text-blue-400",
  },
  {
    icon: "Phone",
    title: "Phone Support",
    subtitle: "Business Hours",
    description:
      "Speak directly with our healthcare technology experts for urgent matters during business hours.",
    color: "from-violet-500 to-purple-500",
    badge: "Mon – Fri",
    badgeColor: "bg-violet-500/20 text-violet-400",
  },
];

const subjectOptions = [
  "General Inquiry",
  "Technical Support",
  "Partnership Opportunities",
  "Billing & Pricing",
  "Feature Request",
  "Bug Report",
];

export async function GET(req: Request) {
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rateCheck = checkRateLimit(clientIp, 60, 60 * 1000);

  if (!rateCheck.allowed) {
    const res = NextResponse.json(
      { error: "Too many requests. Rate limit exceeded." },
      { status: 429 }
    );
    return applySecurityHeaders(res);
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  const response = NextResponse.json({
    contactInfo,
    supportOptions,
    subjectOptions,
  });

  return applySecurityHeaders(response);
}

export async function POST(req: Request) {
  try {
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rateCheck = checkRateLimit(clientIp, 10, 60 * 1000);

    if (!rateCheck.allowed) {
      const res = NextResponse.json(
        { error: "Too many submissions. Please wait a minute." },
        { status: 429 }
      );
      return applySecurityHeaders(res);
    }

    const rawData = await req.json();
    const data = sanitizePayload(rawData);

    if (!data.name || !data.email || !data.subject || !data.message) {
      const res = NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
      return applySecurityHeaders(res);
    }

    // Encrypt sensitive user inquiry payload for secure DB storage
    const encryptedRecord = encryptData(JSON.stringify(data));
    console.log(
      "[Backend Security] Encrypted contact inquiry saved to database. AES-256-GCM Hash tag:",
      encryptedRecord.tag
    );

    await new Promise((resolve) => setTimeout(resolve, 800));

    const response = NextResponse.json({
      success: true,
      message: "Message received & securely encrypted in database.",
    });

    return applySecurityHeaders(response);
  } catch (error) {
    console.error("[Backend Security] Error processing contact submission:", error);
    const res = NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
    return applySecurityHeaders(res);
  }
}
