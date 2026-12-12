"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  Send,
  Mic,
  Loader2,
  Volume2,
  VolumeX,
  Copy,
  Check,
  FileText,
  FolderUp,
  Image as ImageIcon,
  X,
  Plus,
  ArrowUpRight,
  ArrowDown,
  PanelLeft,
  Square,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormattedMarkdown } from "@/components/chat/markdown-renderer";
import { SearchSuggestionsPopup } from "@/components/chat/search-suggestions-popup";
import { ChatSidebar, Conversation } from "@/components/chat/chat-sidebar";
import { MedAssistGptLogo } from "@/components/chat/medassist-gpt-logo";
import { ChatLanguageMode, detectConversationLanguage } from "@/lib/chat-language";
import { generateChatPDF } from "@/lib/pdf-generator";
import { PdfDocumentCard } from "@/components/chat/pdf-document-card";
import {
  LiveThinkingBubble,
  CompletedThoughtAccordion,
  buildDynamicThinkingSteps,
  ThinkingStep,
} from "@/components/chat/thinking-indicator";

interface Message {
  id: string;
  role: "bot" | "user";
  content: string;
  isStreaming?: boolean;
  reasoning?: string;
  thinkingSteps?: ThinkingStep[];
  thinkingDurationMs?: number;
  showPdfCard?: boolean;
  attachments?: AttachedItem[];
  meta?: {
    modelUsed?: string;
    latencyMs?: number;
    recovered?: boolean;
  };
}

interface AttachedItem {
  id: string;
  type: "file" | "folder" | "image";
  name: string;
  content: string;
  fileCount?: number;
}

/**
 * Contextual Follow-Up Suggestions (concise 3 pills for latest AI response only)
 */
function getFollowUpQueries(content: string, lang: ChatLanguageMode = "en"): string[] {
  const text = content.toLowerCase();

  if (lang === "en-hi") {
    if (/\b(cbc|hemoglobin|hematocrit|mcv|wbc|platelet|cholesterol|lipid|glucose|a1c|thyroid|creatinine|lab|report|jaanch)\b/.test(text)) {
      return ["Diet mein kya khaye?", "Next lab test kab karaye?", "PDF report banao"];
    }
    if (/\b(drug|medication|ibuprofen|acetaminophen|paracetamol|dose|dosage|interaction|side effect|dawai|dawa|tablet|goli)\b/.test(text)) {
      return ["Khane ke saath leni hai?", "Side effects kya ho sakte hain?", "PDF report banao"];
    }
    return ["Emergency warning signs kya hain?", "Ghar par kya care karein?", "Doctor ko kab dikhaye?"];
  }

  if (lang === "en-te") {
    if (/\b(cbc|hemoglobin|hematocrit|mcv|wbc|platelet|cholesterol|lipid|glucose|a1c|thyroid|creatinine|lab|report|test)\b/.test(text)) {
      return ["Food & diet em tisukovali?", "Next lab test eppudu cheyinchali?", "PDF report cheyi"];
    }
    if (/\b(drug|medication|ibuprofen|acetaminophen|paracetamol|dose|dosage|interaction|side effect|mandu|mandulu|tablet)\b/.test(text)) {
      return ["Food tarvata vesukovala?", "Side effects em untayi?", "PDF report cheyi"];
    }
    return ["Emergency warning signs enti?", "Intlo care ela tisukovali?", "Doctor ni eppudu kalavali?"];
  }

  if (/\b(cbc|hemoglobin|hematocrit|mcv|wbc|platelet|cholesterol|lipid|glucose|a1c|thyroid|creatinine|lab)\b/.test(text)) {
    return ["Recommended Diet", "Follow-up Lab Timing", "Key Questions for Doctor"];
  }
  if (/\b(drug|medication|ibuprofen|acetaminophen|paracetamol|dose|dosage|interaction|contraindication|side effect)\b/.test(text)) {
    return ["Food & Drug Conflicts", "Missed Dose Guide", "Side Effects Watchlist"];
  }
  if (/\b(symptom|headache|fever|pain|cough|nausea|fatigue|dizzy|rash)\b/.test(text)) {
    return ["Emergency Warning Signs", "Home Care & Remedies", "Recovery Timeline"];
  }
  return ["Preventive Steps", "When to See a Doctor", "Key Questions for Doctor"];
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: "info" | "error"; text: string } | null>(null);

  // Attachments State
  const [attachments, setAttachments] = useState<AttachedItem[]>([]);
  const [showUploadMenu, setShowUploadMenu] = useState(false);

  // Voice & Audio Speech
  const [isRecording, setIsRecording] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeThinkingSteps, setActiveThinkingSteps] = useState<ThinkingStep[]>([]);

  // Sidebar & Conversation History State
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  // Refs to avoid stale closures
  const messagesRef = useRef<Message[]>(messages);
  const activeConvIdRef = useRef<string | null>(activeConversationId);
  const isNearBottomRef = useRef(true);
  const recognitionRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { activeConvIdRef.current = activeConversationId; }, [activeConversationId]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const uploadMenuRef = useRef<HTMLDivElement>(null);

  const showNotice = useCallback((type: "info" | "error", text: string) => {
    setStatusNotice({ type, text });
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = setTimeout(() => setStatusNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
      abortControllerRef.current?.abort();
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Save conversation messages cleanly (always with isStreaming: false)
  const saveMessagesToStorage = useCallback(async (convId: string, msgs: Message[]) => {
    const cleanMsgs = msgs.map((m) => ({ ...m, isStreaming: false }));
    try {
      localStorage.setItem(`medassist-msgs-${convId}`, JSON.stringify(cleanMsgs));
      await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_messages", id: convId, messages: cleanMsgs }),
      });
    } catch { /* ignore */ }
  }, []);

  const loadMessagesFromStorage = useCallback(async (convId: string): Promise<Message[] | null> => {
    try {
      const res = await fetch(`/api/conversations?id=${encodeURIComponent(convId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.messages) && data.messages.length > 0) {
          return data.messages
            .filter((m: Message) => m.id !== "init-1")
            .map((m: Message) => ({ ...m, isStreaming: false }));
        }
      }
    } catch { /* fallback */ }

    try {
      const stored = localStorage.getItem(`medassist-msgs-${convId}`);
      if (stored) {
        return JSON.parse(stored)
          .filter((m: Message) => m.id !== "init-1")
          .map((m: Message) => ({ ...m, isStreaming: false }));
      }
    } catch { /* ignore */ }
    return null;
  }, []);

  const saveCurrentConversation = useCallback(() => {
    const currentId = activeConvIdRef.current;
    const currentMsgs = messagesRef.current;
    if (currentId && currentMsgs.length > 0 && !currentMsgs.some((m) => m.isStreaming)) {
      saveMessagesToStorage(currentId, currentMsgs);
    }
  }, [saveMessagesToStorage]);

  // Load conversations list on mount
  useEffect(() => {
    async function initConversations() {
      let serverConvs: Conversation[] = [];
      try {
        const res = await fetch("/api/conversations");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.conversations)) {
            serverConvs = data.conversations.map((c: any) => ({
              ...c,
              archived: c.archived ?? false,
              timestamp: new Date(c.timestamp),
            }));
          }
        }
      } catch (err) {
        console.error("Failed to fetch server conversations:", err);
      }

      let localConvs: Conversation[] = [];
      try {
        const stored = localStorage.getItem("medassist-conversations");
        if (stored) {
          localConvs = JSON.parse(stored).map((c: any) => ({
            ...c,
            archived: c.archived ?? false,
            timestamp: new Date(c.timestamp),
          }));
        }
      } catch { /* ignore */ }

      const combinedMap = new Map<string, Conversation>();
      serverConvs.forEach((c) => combinedMap.set(c.id, c));
      localConvs.forEach((c) => {
        if (!combinedMap.has(c.id)) combinedMap.set(c.id, c);
      });

      const finalConvs = Array.from(combinedMap.values()).sort(
        (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
      );
      setConversations(finalConvs);
    }

    initConversations();
  }, []);

  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem("medassist-conversations", JSON.stringify(conversations));
    }
  }, [conversations]);

  // Auto-save conversation ONLY once active streaming completes
  useEffect(() => {
    if (messages.length === 0) return;
    if (messages.some((m) => m.isStreaming)) return;

    const userMessages = messages.filter((m) => m.role === "user");
    if (userMessages.length === 0) return;

    const firstUserMsg = userMessages[0].content;
    const lastMsg = messages[messages.length - 1];
    const title = firstUserMsg.length > 50 ? firstUserMsg.substring(0, 50) + "..." : firstUserMsg;
    const preview = lastMsg.content.length > 80 ? lastMsg.content.substring(0, 80) + "..." : lastMsg.content;

    if (activeConversationId) {
      saveMessagesToStorage(activeConversationId, messages);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? { ...c, title, preview, messageCount: messages.length, timestamp: new Date() }
            : c
        )
      );
    } else {
      const newId = `conv-${Date.now()}`;
      setActiveConversationId(newId);
      const newConv: Conversation = {
        id: newId,
        title,
        preview,
        timestamp: new Date(),
        messageCount: messages.length,
        starred: false,
        pinned: false,
        archived: false,
      };

      saveMessagesToStorage(newId, messages);

      fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_conversation", conversation: newConv, messages }),
      }).catch(() => {});

      setConversations((prev) => [newConv, ...prev]);
    }
  }, [messages, activeConversationId, saveMessagesToStorage]);

  // Sidebar Handlers
  const handleNewConversation = useCallback(() => {
    saveCurrentConversation();
    abortControllerRef.current?.abort();
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    setIsRecording(false);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setMessages([]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setAttachments([]);
    setIsLoading(false);
    setIsUploading(false);
    setActiveThinkingSteps([]);
    setActiveConversationId(null);
    setSidebarOpen(false);
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
  }, [saveCurrentConversation]);

  const handleSelectConversation = useCallback(async (id: string) => {
    saveCurrentConversation();
    abortControllerRef.current?.abort();
    const loadedMsgs = await loadMessagesFromStorage(id);
    setMessages(loadedMsgs && loadedMsgs.length > 0 ? loadedMsgs : []);
    setActiveConversationId(id);
    setInput("");
    setAttachments([]);
    setIsLoading(false);
    setSpeakingMessageId(null);
    setSidebarOpen(false);
    isNearBottomRef.current = true;
  }, [saveCurrentConversation, loadMessagesFromStorage]);

  const handleDeleteConversation = useCallback((id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    try { localStorage.removeItem(`medassist-msgs-${id}`); } catch { /* ignore */ }
    fetch(`/api/conversations?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});

    if (activeConversationId === id) {
      setActiveConversationId(null);
      setMessages([]);
    }
  }, [activeConversationId]);

  const handleExportPDF = useCallback(async (convId?: string) => {
    let msgsToExport = messagesRef.current;
    let exportTitle = "MedAssist_AI_Clinical_Summary";

    const targetId = convId || activeConvIdRef.current;
    if (targetId) {
      const targetConv = conversations.find((c) => c.id === targetId);
      if (targetConv) exportTitle = targetConv.title;

      const loaded = await loadMessagesFromStorage(targetId);
      if (loaded && loaded.length > 0) msgsToExport = loaded;
    }

    generateChatPDF(exportTitle, msgsToExport);
  }, [conversations, loadMessagesFromStorage]);

  const handleToggleStar = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const nextState = !c.starred;
          fetch("/api/conversations", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, starred: nextState }),
          }).catch(() => {});
          return { ...c, starred: nextState };
        }
        return c;
      })
    );
  }, []);

  const handleTogglePin = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const nextState = !c.pinned;
          fetch("/api/conversations", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, pinned: nextState }),
          }).catch(() => {});
          return { ...c, pinned: nextState };
        }
        return c;
      })
    );
  }, []);

  const handleToggleArchive = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const nextState = !c.archived;
          fetch("/api/conversations", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, archived: nextState, pinned: false }),
          }).catch(() => {});
          return { ...c, archived: nextState, pinned: false };
        }
        return c;
      })
    );
    if (activeConversationId === id) {
      setActiveConversationId(null);
      setMessages([]);
    }
  }, [activeConversationId]);

  // Smooth smart auto-scroll
  const scrollToBottom = useCallback((force = false, instant = false) => {
    const el = chatContainerRef.current;
    if (!el) return;
    if (force || isNearBottomRef.current) {
      requestAnimationFrame(() => {
        el.scrollTo({
          top: el.scrollHeight,
          behavior: instant ? "auto" : "smooth",
        });
      });
    }
  }, []);

  const handleChatScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distanceFromBottom < 96;
    isNearBottomRef.current = near;
    setShowScrollToBottom(!near);
  }, []);

  useEffect(() => {
    scrollToBottom(false, true);
  }, [messages.length, isLoading, scrollToBottom]);

  // Close upload menu when tapping/clicking outside
  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (target?.closest?.("[data-upload-toggle]")) return;
      if (uploadMenuRef.current && !uploadMenuRef.current.contains(target)) {
        setShowUploadMenu(false);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  // Dismiss open popovers, drawer, or status banners cleanly with Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (showUploadMenu) {
        setShowUploadMenu(false);
        return;
      }
      if (sidebarOpen) {
        setSidebarOpen(false);
        return;
      }
      if (statusNotice) {
        setStatusNotice(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showUploadMenu, sidebarOpen, statusNotice]);

  const handleStopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsLoading(false);
    setActiveThinkingSteps([]);
    setMessages((prev) => prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)));
  }, []);

  // Fast Real-Time Streaming Send Handler
  const handleSend = async (textToSend: string = input) => {
    const trimmed = textToSend.trim();
    if ((!trimmed && attachments.length === 0) || isLoading || isUploading) return;

    let finalPromptText = trimmed;
    if (attachments.length > 0) {
      const attachmentsContext = attachments
        .map((att, idx) => `[ATTACHMENT ${idx + 1} (${att.type.toUpperCase()}): ${att.name}]\n${att.content}`)
        .join("\n\n---\n\n");

      finalPromptText = `[USER ATTACHMENTS INGESTED]\n\n${attachmentsContext}\n\n---\nUser Query: ${trimmed || "Please analyze the attached files/folder/images and provide key medical insights."}`;
    }

    let userDisplayContent = trimmed;
    if (attachments.length > 0) {
      const attNames = attachments.map((a) => `\`${a.name}\``).join(", ");
      userDisplayContent = `📎 Attached (${attachments.length}): ${attNames}\n${trimmed}`;
    }

    const userMsg: Message = {
      id: `usr-${Date.now()}`,
      role: "user",
      content: userDisplayContent,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    const currentHistory = messagesRef.current;
    const dynamicSteps = buildDynamicThinkingSteps(trimmed, attachments.length);
    setActiveThinkingSteps(dynamicSteps);
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setAttachments([]);
    setShowUploadMenu(false);
    setIsLoading(true);
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqStart = typeof performance !== "undefined" ? performance.now() : Date.now();

    const isPdfRequested =
      /\b(pdf|report)\b.*\b(generate|create|make|convert|export|download|get|give|view|show|print|turn|banao|bana|de|do|cheyi|chey|ivvu|ichey)\b|\b(generate|create|make|convert|export|download|get|give|view|show|print|turn|into)\b.*\b(pdf|report)\b|^\s*pdf\s*$/i.test(
        trimmed
      );
    const isImageRequested = /\b(generate|show|draw|display|give|create|view|see|visualize|picture|diagram|image|illustration|photo|scan|x-ray|anatomy)\b.*\b(image|diagram|picture|illustration|photo|visual|scan|x-ray|anatomy|graphic|sketch)\b|\b(image of|diagram of|picture of|illustration of|visual of|draw |show me |display )\b/i.test(trimmed);

    const detectedLang = detectConversationLanguage([...currentHistory, { role: "user", content: trimmed }]);

    const finalizeAssistantContent = (raw: string) => {
      let finalized = raw || "No response received.";
      const normalized = finalized.replace(/[’‘]/g, "'");
      if (
        isPdfRequested &&
        /(not capable|cannot|can't|can not|unable to|not able to|don't have the ability|no way to)\s+(?:\w+\s+){0,4}(create|make|generate|export|produce|convert)\s+(?:\w+\s+){0,3}pdf|turn\s+.{1,45}\s+into\s+a\s+pdf\s+yourself|here's a quick step-by-step guide/i.test(
          normalized
        )
      ) {
        if (detectedLang === "en-hi") {
          finalized =
            "📄 **Clinical PDF Report Taiyaar Hai**: Aapki conversation ka official PDF summary neeche generate ho chuka hai — **Download PDF** ya **View PDF** par click karein.";
        } else if (detectedLang === "en-te") {
          finalized =
            "📄 **Clinical PDF Report Ready Undi**: Mee conversation summary PDF kindha generate ayyindi — **Download PDF** leda **View PDF** paina click cheyandi.";
        } else {
          finalized =
            "📄 **Clinical PDF Report Ready**: Your consultation summary has been compiled into a downloadable PDF below — click **Download PDF** or **View PDF**.";
        }
      }
      const hasImageTag = /!?\[.*?\]\((\/api\/generate-medical-image|https?:)/i.test(finalized) || finalized.includes("/api/generate-medical-image");
      if (isImageRequested && !hasImageTag) {
        let topic = trimmed
          .replace(/\b(please|can you|could you|generate|show|draw|display|give|create|view|see|visualize|picture|diagram|image|illustration|photo|scan|x-ray|anatomy|graphic|of|me|a|an|the)\b/gi, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (!topic || topic.length < 2) topic = "medical condition";
        finalized = `${finalized}\n\n![Medical Illustration: ${topic}](/api/generate-medical-image?prompt=${encodeURIComponent(topic)})`;
      }
      return finalized;
    };

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...currentHistory, { role: "user", content: finalPromptText }],
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`Chat API error (${response.status})`);
      }

      const contentType = response.headers.get("content-type") || "";
      const botMessageId = `bot-${Date.now()}`;

      // Fast real-time SSE streaming
      if (contentType.includes("text/event-stream") && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let streamedContent = "";
        let streamedReasoning = "";
        let botInserted = false;
        let thoughtDurationMs = 0;
        let modelUsed = "openai/gpt-oss-20b";
        let recovered = false;
        let rafId: number | null = null;
        let needsUiFlush = false;

        const flushStreamedUi = () => {
          rafId = null;
          if (!needsUiFlush) return;
          needsUiFlush = false;
          const snapshot = streamedContent;

          if (!botInserted) {
            botInserted = true;
            thoughtDurationMs = Math.max(
              150,
              Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - reqStart)
            );
            setIsLoading(false);
            setMessages((prev) => [
              ...prev,
              {
                id: botMessageId,
                role: "bot",
                content: snapshot,
                isStreaming: true,
                reasoning: streamedReasoning || undefined,
                thinkingSteps: dynamicSteps,
                thinkingDurationMs: thoughtDurationMs,
                showPdfCard: isPdfRequested,
              },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === botMessageId ? { ...m, content: snapshot } : m))
            );
          }
          scrollToBottom(false, true);
        };

        const scheduleStreamedUiFlush = () => {
          needsUiFlush = true;
          if (!botInserted) {
            flushStreamedUi();
            return;
          }
          if (rafId === null) {
            if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
              rafId = window.requestAnimationFrame(flushStreamedUi);
            } else {
              flushStreamedUi();
            }
          }
        };

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split("\n\n");
            buffer = events.pop() || "";

            for (const evt of events) {
              const line = evt.trim();
              if (!line.startsWith("data:")) continue;
              const jsonStr = line.slice(5).trim();
              if (!jsonStr) continue;

              try {
                const payload = JSON.parse(jsonStr);

                if (payload.type === "reasoning" && payload.delta) {
                  streamedReasoning += payload.delta;
                } else if (payload.type === "content" && payload.delta) {
                  streamedContent += payload.delta;
                  scheduleStreamedUiFlush();
                } else if (payload.type === "done") {
                  if (payload.modelUsed) modelUsed = payload.modelUsed;
                  recovered = Boolean(payload.recovered);
                }
              } catch {
                /* ignore malformed event */
              }
            }
          }
          if (needsUiFlush) {
            flushStreamedUi();
          }
        } finally {
          if (rafId !== null && typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        }

        const totalElapsedMs = Math.max(
          1,
          Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - reqStart)
        );
        const finalContent = finalizeAssistantContent(streamedContent);

        if (!botInserted) {
          setMessages((prev) => [
            ...prev,
            {
              id: botMessageId,
              role: "bot",
              content: finalContent,
              isStreaming: false,
              reasoning: streamedReasoning || undefined,
              thinkingSteps: dynamicSteps,
              thinkingDurationMs: totalElapsedMs,
              showPdfCard: isPdfRequested,
              meta: { modelUsed, recovered, latencyMs: totalElapsedMs },
            },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMessageId
                ? {
                    ...m,
                    content: finalContent,
                    isStreaming: false,
                    reasoning: streamedReasoning || undefined,
                    showPdfCard: Boolean(m.showPdfCard || isPdfRequested),
                    meta: { modelUsed, recovered, latencyMs: totalElapsedMs },
                  }
                : m
            )
          );
        }
        scrollToBottom(false, false);
        return;
      }

      // JSON Fallback path
      const data = await response.json();
      const elapsedMs = Math.max(
        1,
        Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - reqStart)
      );
      const finalContent = finalizeAssistantContent(data.message || data.reply || "");

      setMessages((prev) => [
        ...prev,
        {
          id: botMessageId,
          role: "bot",
          content: finalContent,
          isStreaming: false,
          reasoning: data.reasoning || undefined,
          thinkingSteps: dynamicSteps,
          thinkingDurationMs: elapsedMs,
          showPdfCard: isPdfRequested,
          meta: {
            ...data.meta,
            latencyMs: data.meta?.latencyMs || elapsedMs,
          },
        },
      ]);
    } catch (error: any) {
      if (error?.name === "AbortError") {
        setMessages((prev) => prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)));
        showNotice("info", "Generation stopped.");
        return;
      }
      console.error("[LLM Error]:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "bot",
          content: "⚠️ **Connection Notice**: Unable to reach AI service right now. Please retry.",
        },
      ]);
    } finally {
      setIsLoading(false);
      setActiveThinkingSteps([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const resetChat = () => {
    saveCurrentConversation();
    abortControllerRef.current?.abort();
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    setIsRecording(false);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setMessages([]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setAttachments([]);
    setIsLoading(false);
    setIsUploading(false);
    setActiveThinkingSteps([]);
    setActiveConversationId(null);
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
  };

  const toggleSpeak = (id: string, text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      showNotice("info", "Text-to-speech is not supported in this browser.");
      return;
    }

    if (speakingMessageId === id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const activeLang = detectConversationLanguage(messagesRef.current);
    const cleanText = text.replace(/[\*\_#`~]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = activeLang === "en" ? "en-US" : "en-IN";
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    setSpeakingMessageId(id);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleRecording = () => {
    if (isRecording) {
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showNotice("info", "Voice dictation is unavailable on this browser. Type your query below.");
      return;
    }

    const activeLang = detectConversationLanguage(messagesRef.current);
    const recognition = new SpeechRecognition();
    recognition.lang = activeLang === "en" ? "en-US" : "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;

    recognition.onstart = () => setIsRecording(true);
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join("");
      setInput(transcript);
    };
    recognition.onerror = () => {
      setIsRecording(false);
      showNotice("error", "Microphone access was blocked or interrupted.");
    };
    recognition.onend = () => {
      setIsRecording(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch {
      setIsRecording(false);
      showNotice("error", "Could not start voice dictation.");
    }
  };

  const handleSingleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowUploadMenu(false);
    setIsUploading(true);

    try {
      if (file.name.match(/\.pdf$/i)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/parse-pdf", { method: "POST", body: formData });
        const data = await res.json();
        if (res.ok && data.text) {
          setAttachments((prev) => [
            ...prev,
            { id: `file-${Date.now()}`, type: "file", name: file.name, content: data.text },
          ]);
          showNotice("info", `Attached PDF: ${file.name}`);
        } else {
          showNotice("error", data.error || "Could not extract text from PDF.");
        }
      } else {
        const text = await file.text();
        setAttachments((prev) => [
          ...prev,
          { id: `file-${Date.now()}`, type: "file", name: file.name, content: text.substring(0, 5000) },
        ]);
        showNotice("info", `Attached file: ${file.name}`);
      }
    } catch (err) {
      console.error("File upload error:", err);
      showNotice("error", "Failed to read the selected file.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setShowUploadMenu(false);
    setIsUploading(true);

    try {
      const folderName = files[0].webkitRelativePath.split("/")[0] || "Uploaded Folder";
      let aggregatedText = "";
      let validCount = 0;

      for (let i = 0; i < Math.min(files.length, 15); i++) {
        const file = files[i];
        if (file.name.match(/\.(txt|md|json|js|ts|tsx|jsx|csv|html|css)$/i)) {
          const text = await file.text();
          aggregatedText += `--- File: ${file.name} ---\n${text.substring(0, 1500)}\n\n`;
          validCount++;
        }
      }

      setAttachments((prev) => [
        ...prev,
        {
          id: `folder-${Date.now()}`,
          type: "folder",
          name: folderName,
          content: aggregatedText || "Folder contains binary/unsupported files.",
          fileCount: validCount || files.length,
        },
      ]);
      showNotice("info", `Attached folder: ${folderName}`);
    } catch (err) {
      console.error("Folder upload error:", err);
      showNotice("error", "Failed to process selected folder.");
    } finally {
      setIsUploading(false);
      if (folderInputRef.current) folderInputRef.current.value = "";
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowUploadMenu(false);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/analyze-image", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && data.analysis) {
        setAttachments((prev) => [
          ...prev,
          { id: `img-${Date.now()}`, type: "image", name: file.name, content: data.analysis },
        ]);
        showNotice("info", `Analyzed image: ${file.name}`);
      } else {
        showNotice("error", data.error || "Image analysis failed.");
      }
    } catch (err) {
      console.error("Image analysis error:", err);
      showNotice("error", "Failed to analyze the uploaded image.");
    } finally {
      setIsUploading(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const isEmpty = messages.length === 0 && !isLoading;
  const isStreamingAny = messages.some((m) => m.isStreaming);

  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1] }}>
      <section className="relative h-chat-shell bg-background overflow-hidden flex">
        {/* Sidebar */}
        <ChatSidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onNewConversation={handleNewConversation}
          onSelectConversation={handleSelectConversation}
          onDeleteConversation={handleDeleteConversation}
          onToggleStar={handleToggleStar}
          onTogglePin={handleTogglePin}
          onToggleArchive={handleToggleArchive}
          onExportPDF={handleExportPDF}
        />

        {/* Main ChatGPT/Claude-Style Open Canvas Panel */}
        <div className={`flex-1 min-w-0 h-full flex flex-col overflow-hidden transition-[margin-left] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${sidebarOpen ? "lg:ml-[290px]" : ""}`}>
        
        {/* Left Vertical Control Dock (concentric Antigravity style + smooth tactile feedback) */}
        <div className="shrink-0 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-5 pt-2.5 pb-1 [@media(max-height:480px)]:pt-1.5">
          <div className="inline-flex flex-col w-[184px] rounded-[13px] border border-border/55 dark:border-white/[0.08] bg-card/75 dark:bg-[#111827]/75 backdrop-blur-xl p-1 shadow-sm gap-0.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle history sidebar"
              className="w-full h-9 px-2.5 rounded-[9px] flex items-center justify-between text-[13px] font-medium text-foreground/90 hover:bg-muted/80 dark:hover:bg-white/[0.07] transition-colors duration-150 cursor-pointer touch-manipulation select-none"
            >
              <span className="flex items-center gap-2 min-w-0">
                <PanelLeft className="h-4 w-4 text-primary shrink-0" />
                <span>History</span>
              </span>
              {conversations.length > 0 && (
                <span className="rounded-[6px] bg-muted dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground leading-none">
                  {conversations.length}
                </span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={resetChat}
              title="New Conversation"
              className="w-full h-9 px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-foreground bg-muted/45 dark:bg-white/[0.04] hover:bg-primary/10 hover:text-primary dark:hover:bg-white/[0.09] dark:hover:text-white border border-border/40 dark:border-white/[0.07] transition-colors duration-150 cursor-pointer touch-manipulation select-none"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="truncate">New Conversation</span>
            </motion.button>
          </div>
        </div>

        {/* Scrollable Message Reading Canvas */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <div
            ref={chatContainerRef}
            onScroll={handleChatScroll}
            className="flex-1 min-h-0 overflow-y-auto scroll-ios custom-scrollbar"
          >
            <div className="mx-auto max-w-3xl w-full min-h-full pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-6 py-4 sm:py-6 flex flex-col">
              
              {/* Minimal Clean Empty Welcome State */}
              {isEmpty ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="my-auto py-4 flex flex-col items-center text-center px-2"
                >
                  <MedAssistGptLogo size="hero" className="mb-4" />
                  <h2 className="text-[22px] sm:text-[28px] font-bold tracking-tight text-foreground leading-tight">
                    Welcome to{" "}
                    <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 dark:from-blue-400 dark:via-cyan-300 dark:to-indigo-400 bg-clip-text text-transparent">
                      MedAssist GPT
                    </span>
                  </h2>
                  <p className="text-[13px] sm:text-[15px] text-muted-foreground/90 mt-2 max-w-[300px] sm:max-w-md leading-relaxed">
                    How can I help with your health today? Ask about symptoms, medications, lab reports, or clinical guidance.
                  </p>
                </motion.div>
              ) : (
                <div className="space-y-6 pb-4">
                  <AnimatePresence initial={false}>
                    {messages.map((msg, idx) => {
                      const isLatestBot =
                        msg.role === "bot" &&
                        idx === messages.length - 1 &&
                        !msg.isStreaming &&
                        !isLoading;

                      if (msg.role === "user") {
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className="flex flex-col items-end group"
                          >
                            <div className="max-w-[88%] sm:max-w-[75%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3.5 py-2.5 text-[14.5px] sm:text-[15px] leading-relaxed shadow-xs whitespace-pre-wrap break-words">
                              {msg.content}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity px-1"
                              title="Copy"
                            >
                              {copiedId === msg.id ? (
                                <Check className="h-3 w-3 text-emerald-500" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>{copiedId === msg.id ? "Copied" : "Copy"}</span>
                            </button>
                          </motion.div>
                        );
                      }

                      // Full-Width Borderless ChatGPT / Claude AI Output
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full min-w-0 space-y-2"
                        >
                          {/* Minimal Inline Header + Collapsible Thought Duration */}
                          <div className="flex flex-wrap items-center gap-2">
                            <MedAssistGptLogo size="sm" />
                            <span className="text-xs font-semibold text-foreground/90">MedAssist GPT</span>
                          </div>

                          <CompletedThoughtAccordion
                            durationMs={msg.thinkingDurationMs || msg.meta?.latencyMs}
                            steps={msg.thinkingSteps}
                            reasoning={msg.reasoning}
                          />

                          {/* Open Full-Width Formatted Output */}
                          <div className="w-full min-w-0 text-foreground">
                            <FormattedMarkdown content={msg.content} />
                            {msg.isStreaming && (
                              <span
                                aria-hidden="true"
                                className="inline-block w-1.5 h-4 ml-1 align-middle bg-primary animate-pulse rounded-xs"
                              />
                            )}
                          </div>

                          {msg.showPdfCard === true && !msg.isStreaming && (
                            <div className="pt-1">
                              <PdfDocumentCard
                                title={
                                  conversations.find((c) => c.id === activeConversationId)?.title ||
                                  messages.find((m) => m.role === "user")?.content ||
                                  "Clinical Report Summary"
                                }
                                messages={messages}
                              />
                            </div>
                          )}

                          {/* Quiet Action Strip */}
                          {!msg.isStreaming && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => toggleSpeak(msg.id, msg.content)}
                                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors py-1"
                                >
                                  {speakingMessageId === msg.id ? (
                                    <VolumeX className="h-3.5 w-3.5 text-red-500" />
                                  ) : (
                                    <Volume2 className="h-3.5 w-3.5" />
                                  )}
                                  <span>{speakingMessageId === msg.id ? "Stop" : "Listen"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(msg.id, msg.content)}
                                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors py-1"
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                  <span>{copiedId === msg.id ? "Copied" : "Copy"}</span>
                                </button>
                              </div>

                              {msg.meta && (
                                <div className="flex items-center gap-2 text-[10px] opacity-65">
                                  {msg.meta.modelUsed && (
                                    <span className="font-mono hidden sm:inline">{msg.meta.modelUsed}</span>
                                  )}
                                  {msg.meta.latencyMs && <span>{msg.meta.latencyMs}ms</span>}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Sleek Follow-up Chips ONLY on Latest Reply */}
                          {isLatestBot && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {getFollowUpQueries(msg.content, detectConversationLanguage(messages)).map((q, qIdx) => (
                                <button
                                  key={qIdx}
                                  type="button"
                                  onClick={() => handleSend(q)}
                                  className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 hover:bg-muted px-3 py-1.5 text-[11px] font-medium text-foreground/90 transition-colors active:scale-95"
                                >
                                  <span>{q}</span>
                                  <ArrowUpRight className="h-3 w-3 opacity-60" />
                                </button>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {/* Live Left-Side Claude 3-Point Wave Thinking Pill (before first streamed chunk) */}
                  {isLoading && (
                    <LiveThinkingBubble
                      steps={
                        activeThinkingSteps.length > 0
                          ? activeThinkingSteps
                          : buildDynamicThinkingSteps(input)
                      }
                      onProgress={() => scrollToBottom(false, true)}
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Floating Scroll-to-Latest Button */}
          <AnimatePresence>
            {showScrollToBottom && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.85, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: 6 }}
                onClick={() => {
                  isNearBottomRef.current = true;
                  setShowScrollToBottom(false);
                  scrollToBottom(true);
                }}
                aria-label="Scroll to latest message"
                className="absolute bottom-3 right-3 sm:right-6 z-20 h-9 w-9 rounded-full bg-background/95 border border-border shadow-md flex items-center justify-center text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                <ArrowDown className="h-4 w-4" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Clean Bottom ChatGPT / Claude Composer */}
        <div className="shrink-0 bg-background/90 backdrop-blur-md pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="relative mx-auto max-w-3xl w-full pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6">
            <SearchSuggestionsPopup
              input={input}
              isVisible={!isLoading && !isUploading && input.trim().length > 0}
              onSelectSuggestion={(selectedQuery) => {
                setInput("");
                if (textareaRef.current) textareaRef.current.style.height = "auto";
                handleSend(selectedQuery);
              }}
            />

            <AnimatePresence>
              {(statusNotice || isUploading) && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className={`mb-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                    statusNotice?.type === "error"
                      ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300"
                      : "border-primary/30 bg-primary/10 text-primary"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 truncate">
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {isUploading ? "Processing attachment..." : statusNotice?.text}
                    </span>
                  </span>
                  {statusNotice && !isUploading && (
                    <button type="button" onClick={() => setStatusNotice(null)} aria-label="Dismiss notice">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {attachments.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-2 flex flex-wrap gap-1.5 overflow-hidden"
                >
                  {attachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary"
                    >
                      {att.type === "file" && <FileText className="h-3.5 w-3.5" />}
                      {att.type === "folder" && <FolderUp className="h-3.5 w-3.5" />}
                      {att.type === "image" && <ImageIcon className="h-3.5 w-3.5" />}
                      <span className="truncate max-w-[140px] font-medium">{att.name}</span>
                      <button type="button" onClick={() => removeAttachment(att.id)} aria-label={`Remove ${att.name}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleSingleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.txt,.json,.csv,.md"
            />
            <input
              type="file"
              ref={folderInputRef}
              onChange={handleFolderUpload}
              className="hidden"
              //@ts-ignore
              webkitdirectory="true"
              directory=""
            />
            <input
              type="file"
              ref={imageInputRef}
              onChange={handleImageUpload}
              className="hidden"
              accept="image/*"
            />

            <AnimatePresence>
              {showUploadMenu && (
                <motion.div
                  ref={uploadMenuRef}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="origin-bottom-left will-change-transform absolute bottom-16 left-3 sm:left-6 z-50 w-[min(15rem,calc(100vw-2rem))] rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl p-1.5 shadow-xl space-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-muted text-left transition-colors duration-150 touch-manipulation cursor-pointer active:scale-[0.98]"
                  >
                    <FileText className="h-4 w-4 text-blue-500" />
                    Upload Files (PDF, TXT)
                  </button>
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-muted text-left transition-colors duration-150 touch-manipulation cursor-pointer active:scale-[0.98]"
                  >
                    <FolderUp className="h-4 w-4 text-amber-500" />
                    Upload Folder
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-muted text-left transition-colors duration-150 touch-manipulation cursor-pointer active:scale-[0.98]"
                  >
                    <ImageIcon className="h-4 w-4 text-emerald-500" />
                    Upload Image (Scan/Rx)
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pill Input Composer */}
            <div
              onClick={(e) => {
                if (!(e.target as HTMLElement).closest("button, textarea")) {
                  textareaRef.current?.focus();
                }
              }}
              className={`flex items-end gap-1.5 p-1.5 rounded-[22px] border bg-card/90 shadow-sm transition-[border-color,box-shadow] duration-150 ease-out cursor-text ${
                isRecording
                  ? "border-red-500/50 ring-2 ring-red-500/25"
                  : "border-border/60 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15"
              }`}
            >
              <button
                type="button"
                data-upload-toggle
                onClick={() => setShowUploadMenu((prev) => !prev)}
                disabled={isUploading}
                className={`shrink-0 h-9 w-9 rounded-full flex items-center justify-center transition-all duration-150 touch-manipulation cursor-pointer active:scale-95 ${
                  showUploadMenu
                    ? "bg-primary text-primary-foreground rotate-45"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
                aria-label="Add Files, Folders or Images"
              >
                <Plus className="h-4.5 w-4.5" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                enterKeyHint="send"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 112)}px`;
                }}
                onKeyDown={handleKeyDown}
                disabled={isLoading || isRecording || isUploading}
                placeholder={
                  isUploading
                    ? "Processing..."
                    : isRecording
                    ? "Listening..."
                    : "Ask MedAssist GPT..."
                }
                className={`flex-1 min-w-0 resize-none max-h-28 overflow-y-auto scroll-ios bg-transparent text-base md:text-sm leading-6 placeholder:text-muted-foreground/60 focus:outline-none py-1.5 px-1.5 disabled:opacity-50 ${
                  isRecording ? "text-red-500 font-medium" : ""
                }`}
              />

              {isRecording ? (
                <button
                  type="button"
                  onClick={toggleRecording}
                  className="shrink-0 h-9 px-2.5 rounded-full bg-red-500/15 text-red-500 text-xs font-semibold touch-manipulation cursor-pointer active:scale-95 transition-transform"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={toggleRecording}
                  disabled={isLoading || isUploading}
                  className="shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-150 touch-manipulation cursor-pointer active:scale-95 disabled:opacity-40"
                  aria-label="Voice Speech Typing"
                >
                  <Mic className="h-4.5 w-4.5" />
                </button>
              )}

              {isLoading || isStreamingAny ? (
                <Button
                  type="button"
                  onClick={handleStopGeneration}
                  aria-label="Stop response"
                  className="shrink-0 h-9 w-9 rounded-full bg-destructive hover:bg-destructive/90 text-white p-0 touch-manipulation cursor-pointer active:scale-95 transition-transform"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={(!input.trim() && attachments.length === 0) || isRecording || isUploading}
                  aria-label="Send message"
                  className="shrink-0 h-9 w-9 rounded-full bg-primary hover:bg-primary/90 p-0 touch-manipulation cursor-pointer active:scale-95 transition-transform disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>

            <p className="mt-1.5 text-[10px] text-muted-foreground/60 text-center truncate [@media(max-height:480px)]:hidden">
              Clinical AI guidance only • Not a substitute for medical care
            </p>
          </div>
        </div>
      </div>
      </section>
    </MotionConfig>
  );
}
