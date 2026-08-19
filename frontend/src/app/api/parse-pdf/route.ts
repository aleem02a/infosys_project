import { NextResponse } from "next/server";
import PDFParser from "pdf2json";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { sanitizeText } from "@/lib/security/sanitizer";
import { applySecurityHeaders } from "@/lib/security/env-guard";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB max PDF size limit

export async function POST(req: Request) {
  try {
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rateCheck = checkRateLimit(clientIp, 15, 60 * 1000);

    if (!rateCheck.allowed) {
      const res = NextResponse.json(
        { error: "Too many PDF uploads. Rate limit exceeded." },
        { status: 429 }
      );
      return applySecurityHeaders(res);
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      const res = NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      return applySecurityHeaders(res);
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const res = NextResponse.json(
        { error: "PDF file size exceeds maximum 10MB limit." },
        { status: 413 }
      );
      return applySecurityHeaders(res);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return new Promise<Response>((resolve) => {
      const pdfParser = new (PDFParser as any)(null, true);

      pdfParser.on("pdfParser_dataError", (errData: any) => {
        console.error("[Security] PDF Parsing Error:", errData?.parserError || errData);
        const res = NextResponse.json(
          { error: "Failed to parse PDF document safely." },
          { status: 500 }
        );
        resolve(applySecurityHeaders(res));
      });

      pdfParser.on("pdfParser_dataReady", () => {
        const rawText = pdfParser.getRawTextContent();
        if (!rawText || rawText.trim().length === 0) {
          const res = NextResponse.json(
            { error: "No text could be extracted from this PDF" },
            { status: 400 }
          );
          resolve(applySecurityHeaders(res));
        } else {
          const sanitizedExtractedText = sanitizeText(rawText);
          const res = NextResponse.json({ text: sanitizedExtractedText });
          resolve(applySecurityHeaders(res));
        }
      });

      pdfParser.parseBuffer(buffer);
    });
  } catch (error) {
    console.error("[Security] Error reading PDF:", error);
    const res = NextResponse.json(
      { error: "Failed to read PDF file" },
      { status: 500 }
    );
    return applySecurityHeaders(res);
  }
}
