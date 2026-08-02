import { NextResponse } from "next/server";
import { sanitizeText } from "@/lib/security/sanitizer";
import { checkRateLimit } from "@/lib/security/rate-limiter";
import { applySecurityHeaders } from "@/lib/security/env-guard";
import { executeGroqCascadeCompletion } from "@/lib/security/auto-recovery";
import { getDatasetContextString } from "@/lib/medical-dataset";
import { getBrainMemoryContext } from "@/lib/brain-memory";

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
    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) {
      const res = NextResponse.json(
        { error: "GROQ_API_KEY environment variable is missing on the server." },
        { status: 500 }
      );
      return applySecurityHeaders(res);
    }

    // 3. Parse & Sanitize Payload
    const body = await req.json();
    const { messages, model, enableReasoning } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      const res = NextResponse.json(
        { error: "Invalid payload: messages array is required." },
        { status: 400 }
      );
      return applySecurityHeaders(res);
    }

    // Selected model or default
    const selectedModel = model || "llama-3.3-70b-versatile";

    // 4. Dataset context retrieval & AI Brain Memory retrieval
    const datasetContext = getDatasetContextString();
    const brainMemory = getBrainMemoryContext();

    const reasoningInstruction = enableReasoning
      ? "\n\nREASONING MODE ENABLED: Include a brief structured block starting with <thinking> and ending with </thinking> detailing clinical analysis."
      : "";

    const imageRule = "IMAGE GENERATION RULE: ONLY include the medical image tag formatted as " +
      "![Medical Illustration: Condition](/api/generate-medical-image?prompt=condition) " +
      "IF AND ONLY IF the user explicitly asks you to generate an image, create an image, draw a diagram, show a picture, or visualize. " +
      "Do NOT include an image tag for standard text questions unless requested.";

    const linksRule = "AUTHORITATIVE CITATION LINKS INSTRUCTION: Always provide 1-2 clickable markdown reference links to official health organizations " +
      "(CDC, NIH MedlinePlus, WHO, PubMed) when discussing conditions or treatments.";

    const brainMemorySection = "\n\n--- START OF AI BRAIN MEMORY & PATIENT CONSULTATION HISTORY ---\n" +
      `Total Past Patient Consultations Analyzed: ${brainMemory.totalSessions}\n` +
      `Learned Cross-Session Clinical History & Past Queries:\n${brainMemory.learnedContext}\n` +
      "INSTRUCTION: You possess persistent AI Brain Memory across chat sessions. Use this learned history to recognize recurring health concerns, recall previous lab or medication discussions when helpful, and adapt dynamically like a human clinician.\n" +
      "--- END OF AI BRAIN MEMORY ---";

    const systemPrompt = "You are MedAssist AI, an advanced healthcare LLM assistant with persistent Brain Memory. " +
      "You provide helpful, evidence-based information regarding symptoms, drug interactions, disease prediction concepts, and general health advice. " +
      "ALWAYS state clearly that you are an AI and not a substitute for professional medical advice. " +
      "Keep your responses structured, clear, and easy to read using markdown (bullet points, bold text, headings).\n\n" +
      imageRule + "\n\n" +
      linksRule + "\n\n" +
      "CRITICAL INSTRUCTION: You have been provided with a Ground Truth Medical Dataset and persistent AI Brain Memory below. " +
      "You MUST use this dataset as your primary source of truth when answering questions related to its contents." +
      reasoningInstruction +
      brainMemorySection + "\n\n" +
      "--- START OF MEDICAL DATASET ---\n" +
      datasetContext + "\n" +
      "--- END OF MEDICAL DATASET ---";

    const formattedMessages = [
      {
        role: "system",
        content: systemPrompt,
      },
      ...messages.map((msg: any) => ({
        role: msg.role === "bot" ? "assistant" : "user",
        content: sanitizeText(msg.content || ""),
      })),
    ];

    // 5. Execute Auto-Recovery Model Cascade
    const { responseText, modelUsed, recovered } =
      await executeGroqCascadeCompletion(groqApiKey, formattedMessages, {
        primaryModel: selectedModel,
      });

    // 6. Extract reasoning chain if present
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
