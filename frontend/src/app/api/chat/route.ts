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
    const { messages, model, enableReasoning } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      const res = NextResponse.json(
        { error: "Invalid payload: messages array is required." },
        { status: 400 }
      );
      return applySecurityHeaders(res);
    }

    // Selected model or default
    const selectedModel = model || "openai/gpt-oss-20b";

    // 4. Dataset context retrieval & AI Brain Memory retrieval
    const datasetContext = getDatasetContextString();
    const brainMemory = getBrainMemoryContext();

    const reasoningInstruction = enableReasoning
      ? "\n\nREASONING MODE ENABLED: Include a brief structured block starting with <thinking> and ending with </thinking> detailing clinical analysis."
      : "";

    const imageRule = "CRITICAL MEDICAL IMAGE & DIAGRAM INSTRUCTION:\n" +
      "If the user asks to generate, show, view, create, display, or draw an image, diagram, illustration, picture, scan, x-ray, anatomy visual, or visual chart of ANY disease, body part, organ, or medical topic:\n" +
      "You MUST include on its own standalone line the exact markdown image tag formatted as:\n" +
      "![Medical Illustration: Topic](/api/generate-medical-image?prompt=topic_name)\n" +
      "Examples:\n" +
      "- For heart: ![Medical Illustration: Heart Anatomy](/api/generate-medical-image?prompt=heart)\n" +
      "- For brain: ![Medical Illustration: Brain Structure](/api/generate-medical-image?prompt=brain)\n" +
      "- For asthma: ![Medical Illustration: Asthma Airways](/api/generate-medical-image?prompt=asthma)\n" +
      "- For lungs: ![Medical Illustration: Lungs Respiratory](/api/generate-medical-image?prompt=lungs)\n" +
      "- For skin/diabetes/etc: ![Medical Illustration: Topic Name](/api/generate-medical-image?prompt=topic_name)\n" +
      "Always provide this markdown image tag whenever any image or diagram is requested by the user!";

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

    const validMessages = messages
      .filter((msg: any) => msg && typeof msg.content === "string" && msg.content.trim().length > 0)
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

    // 5. Execute Auto-Recovery Model Cascade
    const { responseText, modelUsed, recovered, debugError } =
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
