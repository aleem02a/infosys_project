export type ChatLanguageMode = "en" | "en-hi" | "en-te";

const EXPLICIT_ENGLISH_RE =
  /\b(in english|speak english|english only|reply in english|english mein)\b/i;

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

const HINGLISH_RE =
  /\b(mujhe|mujhko|mere|meri|mera|bukhar|bukhaar|dard|sar|pet|khansi|khasi|jukam|zukam|zukaam|dawai|dawa|dava|goli|kya|kyu|kyon|kaise|kaisa|karu|karo|karein|batao|bataiye|hai|hain|ho|raha|rahi|nahi|chahiye|khana|peena|chakkar|ulti|kabz|dast|gas|seene|kamar|pair|aankh|kaan|gala|neend|kamzori|thakan|accha|haan|hindi|hinglish|english-hindi|eng-hindi)\b/i;

const TENGLISH_RE =
  /\b(naku|naaku|mee|meeku|nenu|jwaram|jvaram|noppi|thala|tala|kadupu|daggu|jalubu|mandulu|mandu|enti|enduku|ela|cheyali|cheyyali|cheppu|cheppandi|undi|unnadi|ledu|vastundi|vastondi|tirugutundi|kalla|gontu|neerasam|nidra|gurinchi|nundi|baga|kaadu|avunu|telugu|tenglish|english-telugu|eng-telugu)\b/i;

/**
 * Detect English, English-Hindi (Hinglish in English A-Z alphabets / Devanagari),
 * or English-Telugu (Tenglish in English A-Z alphabets / Telugu script) from text.
 */
export function detectLanguageFromText(text: string): ChatLanguageMode | null {
  if (!text) return null;
  if (EXPLICIT_ENGLISH_RE.test(text)) return "en";
  if (DEVANAGARI_RE.test(text) || HINGLISH_RE.test(text)) return "en-hi";
  if (TELUGU_SCRIPT_RE.test(text) || TENGLISH_RE.test(text)) return "en-te";
  return null;
}

/**
 * Walk recent user turns newest-first so follow-up turns (like "make it pdf")
 * inherit the active Hinglish/Tenglish/English conversation style automatically.
 */
export function detectConversationLanguage(
  msgs: { role?: string; content?: string }[]
): ChatLanguageMode {
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (!m || m.role === "bot" || m.role === "assistant" || !m.content) continue;
    const detected = detectLanguageFromText(m.content);
    if (detected) return detected;
  }
  return "en";
}
