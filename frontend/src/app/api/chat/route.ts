import { NextResponse } from "next/server";
import { sanitizeText } from "@/lib/security/sanitizer";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { applySecurityHeaders } from "@/lib/security/env-guard";
import { executeGroqCascadeCompletion, executeGroqCascadeStream } from "@/lib/security/auto-recovery";
import { getDatasetContextString } from "@/lib/medical-dataset";
import { getBrainMemoryContext } from "@/lib/brain-memory";
import { detectConversationLanguage } from "@/lib/chat-language";

export async function POST(req: Request) {
  try {
    // 1. Sliding Window Rate Limiter
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rateCheck = checkRateLimit(clientIp, 60, 60 * 1000);

    if (!rateCheck.allowed) {
      const res = NextResponse.json(
        { error: "Rate limit exceeded. Please wait a moment before sending more messages." },
        { status: 429 }
      );
      return applySecurityHeaders(res);
    }

    // 2. Validate API Key
    const groqApiKey = (process.env.GROQ_API_KEY || "").trim().replace(/^["']|["']$/g, "");

    if (!groqApiKey) {
      const res = NextResponse.json(
        { error: "GROQ_API_KEY environment variable is missing on the server." },
        { status: 500 }
      );
      return applySecurityHeaders(res);
    }

    // 3. Parse & Sanitize Payload
    const body = await req.json();
    const { messages, model, stream, languageMode } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      const res = NextResponse.json(
        { error: "Invalid payload: messages array is required." },
        { status: 400 }
      );
      return applySecurityHeaders(res);
    }

    // Selected model or default
    const selectedModel = model || "openai/gpt-oss-20b";

    // Inspect user turns (latest first, falling back to recent conversation language automatically like ChatGPT)
    const userMsgs = [...messages]
      .reverse()
      .filter((m: any) => m && m.role !== "assistant" && m.role !== "bot" && typeof m.content === "string");
    const rawLastUserMsg = userMsgs[0]?.content || "";

    const isPdfIntent =
      /\b(pdf|report)\b.*\b(generate|create|make|convert|export|download|get|give|view|show|print|turn|banao|bana|de|do|cheyi|chey|ivvu|ichey)\b|\b(generate|create|make|convert|export|download|get|give|view|show|print|turn|into)\b.*\b(pdf|report)\b|^\s*pdf\s*$/i.test(
        rawLastUserMsg
      );

    const hasDevanagari = /[\u0900-\u097F]/.test(rawLastUserMsg);
    const hasTeluguScript = /[\u0C00-\u0C7F]/.test(rawLastUserMsg);

    const detectedContextLang = detectConversationLanguage(messages);

    const effectiveLang: "en" | "en-hi" | "en-te" =
      languageMode === "en-hi" || languageMode === "en-te"
        ? languageMode
        : detectedContextLang || "en";

    // 4. Dataset context retrieval & AI Brain Memory retrieval
    const datasetContext = getDatasetContextString();
    const brainMemory = getBrainMemoryContext();

    const formattingRule = "RESPONSE STYLE & MOBILE READABILITY:\n" +
      "- Respond directly and concisely like ChatGPT and Claude (target ~150-280 words unless detailed depth is explicitly requested).\n" +
      "- Use crisp headings (###), short paragraphs, and bullet lists.\n" +
      "- When using tables (e.g. Lab Summary or comparisons), keep tables concise (4-6 key rows, max 3 short columns) and NEVER put <br> tags inside cells.";

    const languageRule =
      effectiveLang === "en-hi"
        ? "LANGUAGE MODE — ENGLISH-HINDI (HINGLISH IN ENGLISH ALPHABETS):\n" +
          (hasDevanagari
            ? "- The user wrote in Devanagari Hindi script. Respond clearly in Hindi paired with key medical terms in English.\n"
            : "- Respond naturally like ChatGPT in English-Hindi (Hinglish) using English (Roman A-Z) alphabets blended seamlessly with standard English medical terms (e.g., 'Aapko viral fever ho sakta hai. Doctor ki salah se Paracetamol lein aur khoob paani piyein.').\n" +
              "- Use English (Roman A-Z) alphabets rather than Devanagari script unless the user explicitly writes in Devanagari or requests Hindi script.")
        : effectiveLang === "en-te"
          ? "LANGUAGE MODE — ENGLISH-TELUGU (TENGLISH IN ENGLISH ALPHABETS):\n" +
            (hasTeluguScript
              ? "- The user wrote in Telugu script. Respond clearly in Telugu paired with key medical terms in English.\n"
              : "- Respond naturally like ChatGPT in English-Telugu (Tenglish) using English (Roman A-Z) alphabets blended seamlessly with standard English medical terms (e.g., 'Meeku viral fever leda throat infection undavachu. Doctor salaha tho Paracetamol vaadandi mariyu ekkuva water thaagandi.').\n" +
                "- Use English (Roman A-Z) alphabets rather than Telugu script unless the user explicitly writes in Telugu script or requests Telugu script.")
          : "MULTILINGUAL CHATGPT BEHAVIOR:\n" +
            "- Automatically understand and reply in English, English-Hindi (Hinglish written in English A-Z alphabets), English-Telugu (Tenglish written in English A-Z alphabets), Devanagari Hindi, or Telugu script to naturally match whichever language the user writes in.";

    const pdfRule =
      "BUILT-IN PDF EXPORT CAPABILITY:\n" +
      "- MedAssist GPT has a built-in instant PDF generator (an interactive Download PDF & View PDF card rendered automatically right below your reply whenever the user asks for a PDF).\n" +
      "- NEVER say 'I can\\'t create a PDF', 'I cannot generate PDF files', or 'unable to make a PDF'.\n" +
      "- NEVER give manual DIY instructions (Word, Google Docs, Print-to-PDF, or Markdown conversion).\n" +
      (isPdfIntent
        ? "- ACTIVE PDF REQUEST NOW: Confirm warmly that the downloadable Clinical PDF Report card is ready directly below, and give a concise 3-5 bullet recap of the conversation/topic included in the PDF (matching the active language style)."
        : "- If the user later asks to convert a reply into PDF, simply confirm the PDF card below is ready and summarize key points.");

    const imageRule = "MEDICAL IMAGE & DIAGRAM RULE:\n" +
      "If the user explicitly asks to show, draw, or generate a medical image, diagram, scan, or anatomy visual, include on its own line:\n" +
      "![Medical Illustration: Topic](/api/generate-medical-image?prompt=topic_name)";

    const linksRule = "CITATIONS: Include 1-2 concise markdown reference links (CDC, NIH MedlinePlus, WHO) when discussing conditions or treatments.";

    const brainMemorySection = brainMemory.totalSessions > 0
      ? `\n\n--- PATIENT MEMORY (${brainMemory.totalSessions} past sessions) ---\n${brainMemory.learnedContext}\n--- END MEMORY ---`
      : "";

    const systemPrompt = "You are MedAssist GPT, a fast, helpful, evidence-based healthcare assistant. " +
      "Provide accurate medical information on symptoms, drug interactions, lab ranges, and wellness while noting clearly that you are an AI and not a substitute for a physician.\n\n" +
      formattingRule + "\n\n" +
      languageRule + "\n\n" +
      pdfRule + "\n\n" +
      imageRule + "\n\n" +
      linksRule +
      brainMemorySection + "\n\n" +
      "--- MEDICAL REFERENCE DATASET ---\n" +
      datasetContext + "\n" +
      "--- END DATASET ---";

    const validMessages = messages
      .filter((msg: any) => msg && typeof msg.content === "string" && msg.content.trim().length > 0)
      .slice(-14)
      .map((msg: any) => ({
        role: msg.role === "bot" || msg.role === "assistant" ? "assistant" : "user",
        content: sanitizeText(msg.content.trim()),
      }));

    const formattedMessages = [
      {
        role: "system",
        content: systemPrompt,
      },
      ...validMessages,
    ];

    // 5A. Real-time SSE Streaming path for fast ChatGPT / Claude live token display
    if (stream) {
      const streamResult = await executeGroqCascadeStream(
        groqApiKey,
        formattedMessages,
        { primaryModel: selectedModel },
        req.signal
      );

      const encoder = new TextEncoder();

      if (!streamResult) {
        const fallbackStream = new ReadableStream({
          start(controller) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "content",
                  delta: "MedAssist AI is temporarily experiencing heavy load. Please try again in a moment.",
                })}\n\n`
              )
            );
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "done",
                  modelUsed: "local-dataset-fallback",
                  recovered: true,
                })}\n\n`
              )
            );
            controller.close();
          },
        });
        return new Response(fallbackStream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      const { response: groqRes, modelUsed, recovered } = streamResult;
      const reader = groqRes.body!.getReader();
      const decoder = new TextDecoder();

      const sseStream = new ReadableStream({
        async start(controller) {
          let buffer = "";
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";

              for (const rawLine of lines) {
                const line = rawLine.trim();
                if (!line.startsWith("data:")) continue;
                const payload = line.slice(5).trim();
                if (payload === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(payload);
                  const delta = parsed.choices?.[0]?.delta;
                  if (delta?.reasoning) {
                    controller.enqueue(
                      encoder.encode(
                        `data: ${JSON.stringify({ type: "reasoning", delta: delta.reasoning })}\n\n`
                      )
                    );
                  }
                  if (delta?.content) {
                    controller.enqueue(
                      encoder.encode(
                        `data: ${JSON.stringify({ type: "content", delta: delta.content })}\n\n`
                      )
                    );
                  }
                } catch {
                  /* skip malformed SSE chunk */
                }
              }
            }

            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "done",
                  modelUsed,
                  recovered,
                  timestamp: new Date().toISOString(),
                })}\n\n`
              )
            );
          } catch (err) {
            console.error("[Chat SSE Stream Error]:", err);
          } finally {
            controller.close();
          }
        },
        cancel() {
          reader.cancel().catch(() => {});
        },
      });

      return new Response(sseStream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // 5B. Standard JSON fallback path
    const { responseText, modelUsed, recovered, debugError } =
      await executeGroqCascadeCompletion(groqApiKey, formattedMessages, {
        primaryModel: selectedModel,
      });

    let reasoningText = "";
    let cleanedResponse = responseText;

    const thinkingMatch = responseText.match(/<thinking>([\s\S]*?)<\/thinking>/);
    if (thinkingMatch) {
      reasoningText = thinkingMatch[1].trim();
      cleanedResponse = responseText.replace(/<thinking>[\s\S]*?<\/thinking>/, "").trim();
    }

    const responsePayload = NextResponse.json({
      message: cleanedResponse,
      reasoning: reasoningText || undefined,
      meta: {
        modelUsed,
        recovered,
        debugError: debugError || undefined,
        timestamp: new Date().toISOString(),
      },
    });

    return applySecurityHeaders(responsePayload);
  } catch (error: any) {
    console.error("[Chat API Error]:", error);

    const errorRes = NextResponse.json(
      { error: error.message || "Internal server error occurred in Chat AI API." },
      { status: 500 }
    );
    return applySecurityHeaders(errorRes);
  }
}
