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
  primaryModel: "llama-3.3-70b-versatile",
  fallbackModels: ["llama3-8b-8192", "mixtral-8x7b-32768", "gemma2-9b-it"],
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
): Promise<{ responseText: string; modelUsed: string; recovered: boolean }> {
  const settings = { ...DEFAULT_CASCADE, ...config };
  const modelList = [settings.primaryModel, ...settings.fallbackModels];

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
            max_tokens: 768,
          }),
        },
        settings.maxRetriesPerModel
      );

      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          return {
            responseText: text,
            modelUsed: currentModel,
            recovered: isFallback,
          };
        }
      } else {
        const errText = await res.text();
        console.warn(
          `[Auto-Recovery] Model ${currentModel} returned ${res.status}: ${errText}`
        );
      }
    } catch (error) {
      console.error(
        `[Auto-Recovery] Exception on model ${currentModel}:`,
        error
      );
    }
  }

  // Graceful Fallback if all models fail
  return {
    responseText:
      "MedAssist AI Auto-Recovery Warning: Our AI network is currently experiencing heavy load. Please try again shortly or check common symptom guidance below.",
    modelUsed: "local-dataset-fallback",
    recovered: true,
  };
}
