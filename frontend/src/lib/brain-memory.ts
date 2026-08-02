import fs from "fs";
import path from "path";

const conversationsFilePath = path.join(process.cwd(), "public", "data", "conversations.json");
const messagesFilePath = path.join(process.cwd(), "public", "data", "messages.json");

export interface BrainMemoryInsight {
  totalSessions: number;
  recentTopics: string[];
  learnedContext: string;
}

/**
 * Reads all stored chat histories from public/data JSON files
 * and compiles an AI Brain Memory context string for system prompt injection.
 */
export function getBrainMemoryContext(): BrainMemoryInsight {
  try {
    let conversations: any[] = [];
    if (fs.existsSync(conversationsFilePath)) {
      const fileData = fs.readFileSync(conversationsFilePath, "utf8");
      conversations = JSON.parse(fileData);
    }

    let messagesMap: Record<string, any[]> = {};
    if (fs.existsSync(messagesFilePath)) {
      const fileData = fs.readFileSync(messagesFilePath, "utf8");
      messagesMap = JSON.parse(fileData);
    }

    if (!conversations || conversations.length === 0) {
      return {
        totalSessions: 0,
        recentTopics: ["General Consultation"],
        learnedContext: "No previous consultation records stored yet.",
      };
    }

    const recentTopics = conversations.slice(0, 8).map((c) => c.title || "Consultation");
    let summaryLines: string[] = [];

    conversations.slice(0, 10).forEach((conv, idx) => {
      const msgs = messagesMap[conv.id] || [];
      const userQueries = msgs
        .filter((m) => m.role === "user")
        .map((m) => m.content.substring(0, 120))
        .slice(0, 2);

      const snippet = userQueries.length > 0 ? userQueries.join(" | ") : "General Health Discussion";
      summaryLines.push(`- Session ${idx + 1} (${conv.date || "Recent"}, Topic: "${conv.title}"): Key Queries: [${snippet}]`);
    });

    const learnedContext = summaryLines.join("\n");

    return {
      totalSessions: conversations.length,
      recentTopics,
      learnedContext,
    };
  } catch (err) {
    console.error("Error generating Brain Memory context:", err);
    return {
      totalSessions: 0,
      recentTopics: ["General Consultation"],
      learnedContext: "Brain memory system initialized.",
    };
  }
}
