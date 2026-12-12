/**
 * Backend Auto-Recovery & Resiliency Engine
 * Handles Model Cascading, Exponential Backoff Retries, and Graceful Fallback Responses
 */

export interface ModelCascadeConfig {
  primaryModel: string;
  fallbackModels: string[];
  maxRetriesPerModel: number;
}

const DEFAULT_CASCADE: ModelCascadeConfig = {
  primaryModel: "openai/gpt-oss-20b",
  fallbackModels: ["openai/gpt-oss-120b", "qwen/qwen3.6-27b", "groq/compound", "groq/compound-mini"],
  maxRetriesPerModel: 2,
};

/**
 * Executes a fetch request with exponential backoff retries
 */
export async function fetchWithExponentialBackoff(
  url: string,
  options: RequestInit,
  retries: number = 2,
  delayMs: number = 500
): Promise<Response> {
  try {
    const response = await fetch(url, options);

    // Retry on server errors or rate-limit status codes (5xx, 429)
    if ((response.status >= 500 || response.status === 429) && retries > 0) {
      console.warn(
        `[Auto-Recovery] Transient error ${response.status}. Retrying in ${delayMs}ms...`
      );
      await new Promise((res) => setTimeout(res, delayMs));
      return fetchWithExponentialBackoff(url, options, retries - 1, delayMs * 2);
    }

    return response;
  } catch (err) {
    if (retries > 0) {
      console.warn(
        `[Auto-Recovery] Network fetch exception. Retrying in ${delayMs}ms...`,
        err
      );
      await new Promise((res) => setTimeout(res, delayMs));
      return fetchWithExponentialBackoff(url, options, retries - 1, delayMs * 2);
    }
    throw err;
  }
}

/**
 * Executes AI Chat Completion with automatic Model Cascading Recovery
 */
export async function executeGroqCascadeCompletion(
  apiKey: string,
  formattedMessages: any[],
  config: Partial<ModelCascadeConfig> = {}
): Promise<{ responseText: string; modelUsed: string; recovered: boolean; debugError?: string }> {
  const settings = { ...DEFAULT_CASCADE, ...config };
  const modelList = [settings.primaryModel, ...settings.fallbackModels];
  let lastError = "";

  for (let i = 0; i < modelList.length; i++) {
    const currentModel = modelList[i];
    const isFallback = i > 0;

    try {
      console.log(`[Auto-Recovery] Requesting Groq model: ${currentModel}`);

      const res = await fetchWithExponentialBackoff(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: currentModel,
            messages: formattedMessages,
            temperature: 0.3,
            max_tokens: 1000,
          }),
        },
        settings.maxRetriesPerModel
      );

      if (res.ok) {
        const data = await res.json();
        const msg = data.choices?.[0]?.message;
        const text = msg?.content || msg?.reasoning;
        if (text) {
          return {
            responseText: text,
            modelUsed: currentModel,
            recovered: isFallback,
          };
        }
      } else {
        const errText = await res.text();
        lastError = `Model ${currentModel} returned ${res.status}: ${errText}`;
        console.error(`[Auto-Recovery] ${lastError}`);
      }
    } catch (error: any) {
      lastError = `Exception on model ${currentModel}: ${error?.message || error}`;
      console.error(`[Auto-Recovery] ${lastError}`);
    }
  }

  // Graceful Fallback if all models fail
  return {
    responseText:
      "MedAssist AI Auto-Recovery Warning: Our AI network is currently experiencing heavy load. Please try again shortly or check common symptom guidance below.",
    modelUsed: "local-dataset-fallback",
    recovered: true,
    debugError: lastError,
  };
}

/**
 * Connects to Groq with streaming enabled across the model cascade and returns the live Response stream.
 */
export async function executeGroqCascadeStream(
  apiKey: string,
  formattedMessages: any[],
  config: Partial<ModelCascadeConfig> = {},
  signal?: AbortSignal
): Promise<{ response: Response; modelUsed: string; recovered: boolean } | null> {
  const settings = { ...DEFAULT_CASCADE, ...config };
  const modelList = [settings.primaryModel, ...settings.fallbackModels];

  for (let i = 0; i < modelList.length; i++) {
    const currentModel = modelList[i];
    const isFallback = i > 0;

    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: currentModel,
          messages: formattedMessages,
          temperature: 0.3,
          max_tokens: 2048,
          stream: true,
        }),
      });

      if (res.ok && res.body) {
        return { response: res, modelUsed: currentModel, recovered: isFallback };
      }
    } catch (error: any) {
      if (error?.name === "AbortError") throw error;
      console.warn(`[Auto-Recovery Stream] Failed on ${currentModel}:`, error?.message || error);
    }
  }

  return null;
}
