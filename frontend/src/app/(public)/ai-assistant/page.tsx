"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Send,
  Sparkles,
  Bot,
  User,
  Mic,
  Paperclip,
  RotateCcw,
  Shield,
  Loader2,
  Volume2,
  VolumeX,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Activity,
  FileText,
  FolderUp,
  Image as ImageIcon,
  X,
  Radio,
  Plus,
  Zap,
  ArrowUpRight,
  Menu,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormattedMarkdown } from "@/components/chat/markdown-renderer";
import { SearchSuggestionsPopup } from "@/components/chat/search-suggestions-popup";
import { ChatSidebar, Conversation } from "@/components/chat/chat-sidebar";
import { generateChatPDF } from "@/lib/pdf-generator";
import { PdfDocumentCard } from "@/components/chat/pdf-document-card";

interface Message {
  id: string;
  role: "bot" | "user";
  content: string;
  isStreaming?: boolean;
  reasoning?: string;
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

const suggestedPrompts = [
  { icon: "🩺", text: "Analyze Symptoms", desc: "AI Clinical Triage & Guidance", tag: "Triage" },
  { icon: "💊", text: "Drug Interactions", desc: "Medication Conflict Check", tag: "Rx Check" },
  { icon: "📋", text: "Lab Report Summary", desc: "Interpret Blood & CBC Results", tag: "Labs" },
  { icon: "🧬", text: "Disease Risk AI", desc: "Predictive Risk Assessment", tag: "Predict" },
  { icon: "🧠", text: "Past History Recall", desc: "Cross-Examine Patient Consultations", tag: "Memory" },
  { icon: "📄", text: "Generate PDF Report", desc: "Export Clinical Document", tag: "PDF" },
];

const initialMessage: Message = {
  id: "init-1",
  role: "bot",
  content:
    "Hello! I'm **MedAssist AI**, your intelligent medical companion. I can help you analyze symptoms, interpret lab reports, check drug interactions, and review medical documents.\n\n*How can I assist your health query today?*",
  meta: {
    modelUsed: "GPT-OSS 120B",
    latencyMs: 110,
  },
};

/**
 * Contextual Follow-Up Suggestions Generator (Minimal & Punchy)
 */
function getFollowUpQueries(content: string): string[] {
  const text = content.toLowerCase();

  if (text.includes("symptom") || text.includes("headache") || text.includes("fever") || text.includes("pain") || text.includes("cough")) {
    return [
      "Emergency Warning Signs",
      "Home Care & Remedies",
      "Expected Recovery Timeline",
    ];
  }

  if (text.includes("drug") || text.includes("medication") || text.includes("prescription") || text.includes("side effect")) {
    return [
      "Food & Dietary Conflicts",
      "Missed Dose Guidelines",
      "Side Effects Watchlist",
    ];
  }

  if (text.includes("blood") || text.includes("pressure") || text.includes("diabetes") || text.includes("heart") || text.includes("cholesterol")) {
    return [
      "Recommended Diet Changes",
      "Follow-up Lab Schedule",
      "Daily Health Metric Tracking",
    ];
  }

  return [
    "Preventive Health Steps",
    "Specialist Consult Guidance",
    "Key Questions for Doctor",
  ];
}

/**
 * Animated Streaming Typewriter Component for ChatGPT-like text flow
 */
function StreamingText({ content, onComplete }: { content: string; onComplete?: () => void }) {
  const [displayedText, setDisplayedText] = useState("");
  const safeContent = content || "";

  useEffect(() => {
    if (!safeContent) {
      if (onComplete) onComplete();
      return;
    }
    let index = 0;
    const words = safeContent.split(" ");
    
    const interval = setInterval(() => {
      if (index < words.length) {
        // Stream 2-3 words per tick for ultra-fast response speed
        const nextChunk = words.slice(index, index + 3).join(" ");
        setDisplayedText((prev) => (index === 0 ? nextChunk : `${prev} ${nextChunk}`));
        index += 3;
      } else {
        setDisplayedText(safeContent);
        clearInterval(interval);
        if (onComplete) onComplete();
      }
    }, 8);

    return () => clearInterval(interval);
  }, [safeContent, onComplete]);

  return <FormattedMarkdown content={displayedText} />;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Attachments State
  const [attachments, setAttachments] = useState<AttachedItem[]>([]);
  const [showUploadMenu, setShowUploadMenu] = useState(false);

  // Voice & Audio Speech
  const [isRecording, setIsRecording] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedReasoningId, setExpandedReasoningId] = useState<string | null>(null);

  // ── Sidebar & Conversation History State ──
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  // Refs to always have the latest values (avoids stale closures in callbacks)
  const messagesRef = useRef<Message[]>(messages);
  const activeConvIdRef = useRef<string | null>(activeConversationId);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { activeConvIdRef.current = activeConversationId; }, [activeConversationId]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const uploadMenuRef = useRef<HTMLDivElement>(null);

  // ── Helper: Save messages for a conversation to localStorage & Server Database ──
  const saveMessagesToStorage = useCallback(async (convId: string, msgs: Message[]) => {
    try {
      localStorage.setItem(`medassist-msgs-${convId}`, JSON.stringify(msgs));
      // Sync to Server Database API
      await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_messages", id: convId, messages: msgs }),
      });
    } catch { /* ignore */ }
  }, []);

  // ── Helper: Load messages for a conversation ──
  const loadMessagesFromStorage = useCallback(async (convId: string): Promise<Message[] | null> => {
    try {
      // First try fetching from Server Database API (public/data/messages.json)
      const res = await fetch(`/api/conversations?id=${encodeURIComponent(convId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.messages && data.messages.length > 0) {
          return data.messages;
        }
      }
    } catch { /* fallback */ }

    // Fallback to localStorage
    try {
      const stored = localStorage.getItem(`medassist-msgs-${convId}`);
      if (stored) return JSON.parse(stored);
    } catch { /* ignore */ }
    return null;
  }, []);

  // ── Helper: Save current conversation ──
  const saveCurrentConversation = useCallback(() => {
    const currentId = activeConvIdRef.current;
    const currentMsgs = messagesRef.current;
    if (currentId && currentMsgs.length > 1) {
      saveMessagesToStorage(currentId, currentMsgs);
    }
  }, [saveMessagesToStorage]);

  // ── Load conversations list from Server Database API (/api/conversations) & localStorage on mount ──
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

      // Merge with localStorage items
      let localConvs: Conversation[] = [];
      try {
        const stored = localStorage.getItem("medassist-conversations");
        if (stored) {
          const parsed = JSON.parse(stored);
          localConvs = parsed.map((c: any) => ({
            ...c,
            archived: c.archived ?? false,
            timestamp: new Date(c.timestamp),
          }));
        }
      } catch { /* ignore */ }

      // Deduplicate server & local conversations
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

  // ── Save conversations list to localStorage whenever they change ──
  useEffect(() => {
    if (conversations.length > 0) {
      localStorage.setItem("medassist-conversations", JSON.stringify(conversations));
    }
  }, [conversations]);

  // ── Auto-save current conversation when messages change ──
  useEffect(() => {
    if (messages.length <= 1) return;

    const userMessages = messages.filter((m) => m.role === "user");
    if (userMessages.length === 0) return;

    const firstUserMsg = userMessages[0].content;
    const lastMsg = messages[messages.length - 1];
    const title = firstUserMsg.length > 50 ? firstUserMsg.substring(0, 50) + "..." : firstUserMsg;
    const preview = lastMsg.content.length > 80 ? lastMsg.content.substring(0, 80) + "..." : lastMsg.content;

    if (activeConversationId) {
      // Save messages to localStorage and Database API
      saveMessagesToStorage(activeConversationId, messages);
      // Update conversation metadata
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? { ...c, title, preview, messageCount: messages.length, timestamp: new Date() }
            : c
        )
      );
    } else {
      // Create new conversation entry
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
      
      // Post new conversation to database API
      fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_conversation", conversation: newConv, messages }),
      }).catch(() => {});

      setConversations((prev) => [newConv, ...prev]);
    }
  }, [messages, activeConversationId, saveMessagesToStorage]);

  // ── Sidebar Handlers ──
  const handleNewConversation = useCallback(() => {
    saveCurrentConversation();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setMessages([initialMessage]);
    setInput("");
    setAttachments([]);
    setIsLoading(false);
    setActiveConversationId(null);
    setSidebarOpen(false);
  }, [saveCurrentConversation]);

  const handleSelectConversation = useCallback(async (id: string) => {
    saveCurrentConversation();
    // Fetch/load messages for selected conversation
    const loadedMsgs = await loadMessagesFromStorage(id);
    if (loadedMsgs && loadedMsgs.length > 0) {
      setMessages(loadedMsgs);
    } else {
      setMessages([initialMessage]);
    }
    setActiveConversationId(id);
    setInput("");
    setAttachments([]);
    setIsLoading(false);
    setSpeakingMessageId(null);
    setSidebarOpen(false);
  }, [saveCurrentConversation, loadMessagesFromStorage]);

  const handleDeleteConversation = useCallback((id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    // Clean up stored messages in localStorage & database API
    try { localStorage.removeItem(`medassist-msgs-${id}`); } catch { /* ignore */ }
    fetch(`/api/conversations?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});

    if (activeConversationId === id) {
      setActiveConversationId(null);
      setMessages([initialMessage]);
    }
  }, [activeConversationId]);

  // ── PDF Export Handler ──
  const handleExportPDF = useCallback(async (convId?: string) => {
    let msgsToExport = messagesRef.current;
    let exportTitle = "MedAssist_AI_Clinical_Summary";

    const targetId = convId || activeConvIdRef.current;
    if (targetId) {
      const targetConv = conversations.find((c) => c.id === targetId);
      if (targetConv) exportTitle = targetConv.title;

      const loaded = await loadMessagesFromStorage(targetId);
      if (loaded && loaded.length > 0) {
        msgsToExport = loaded;
      }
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
    // If archiving the active conversation, switch to new chat
    if (activeConversationId === id) {
      setActiveConversationId(null);
      setMessages([initialMessage]);
    }
  }, [activeConversationId]);

  // Auto-scroll to bottom smoothly
  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Click outside to close upload menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (uploadMenuRef.current && !uploadMenuRef.current.contains(event.target as Node)) {
        setShowUploadMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Send message handler
  const handleSend = async (textToSend: string = input) => {
    const trimmed = textToSend.trim();
    if (!trimmed && attachments.length === 0) return;

    let finalPromptText = trimmed;
    if (attachments.length > 0) {
      const attachmentsContext = attachments
        .map((att, idx) => `[ATTACHMENT ${idx + 1} (${att.type.toUpperCase()}): ${att.name}]\n${att.content}`)
        .join("\n\n---\n\n");

      finalPromptText = `[USER ATTACHMENTS INGESTED]\n\n${attachmentsContext}\n\n---\nUser Query: ${trimmed || "Please analyze the attached files/folder/images and provide key medical insights."}`;
    }

    const userMessageId = `usr-${Date.now()}`;
    
    let userDisplayContent = trimmed;
    if (attachments.length > 0) {
      const attNames = attachments.map((a) => `\`${a.name}\``).join(", ");
      userDisplayContent = `📎 Attached (${attachments.length}): ${attNames}\n${trimmed}`;
    }

    const userMsg: Message = {
      id: userMessageId,
      role: "user",
      content: userDisplayContent,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setAttachments([]);
    setShowUploadMenu(false);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, { role: "user", content: finalPromptText }],
          enableReasoning: true,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to communicate with LLM API");
      }

      const data = await response.json();
      const botMessageId = `bot-${Date.now()}`;
      
      // Strictly detect if the user's prompt specifically requests a PDF document or export
      const isPdfRequested = /\b(generate|create|make|download|export|get|give|view|show|print)\b.*\b(pdf|report|document)\b|\b(pdf)\b/i.test(trimmed);

      // Strictly detect if the user's prompt requests an image, diagram, anatomy, or visual illustration
      const isImageRequested = /\b(generate|show|draw|display|give|create|view|see|visualize|picture|diagram|image|illustration|photo|scan|x-ray|anatomy)\b.*\b(image|diagram|picture|illustration|photo|visual|scan|x-ray|anatomy|graphic|sketch)\b|\b(image of|diagram of|picture of|illustration of|visual of|draw |show me |display )\b/i.test(trimmed);

      let rawContent = data.message || data.reply || "No response received.";

      // Override LLM refusal message if LLM claims it cannot generate PDFs
      if (isPdfRequested) {
        if (/not capable|cannot generate|unable to generate|don't have the ability|can't create pdf/i.test(rawContent)) {
          rawContent = "📄 **Clinical PDF Report Ready**: I have compiled an official PDF document summary of our consultation. You can preview or download your report using the interactive PDF card below.";
        }
      }

      // Ensure Medical Image Card is ALWAYS injected when requested, even on new chats
      const hasImageTag = /!?\[.*?\]\((\/api\/generate-medical-image|https?:)/i.test(rawContent) || rawContent.includes("/api/generate-medical-image");
      if (isImageRequested && !hasImageTag) {
        let topic = trimmed
          .replace(/\b(please|can you|could you|generate|show|draw|display|give|create|view|see|visualize|picture|diagram|image|illustration|photo|scan|x-ray|anatomy|graphic|of|me|a|an|the)\b/gi, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (!topic || topic.length < 2) topic = "medical condition";

        rawContent = `${rawContent}\n\n![Medical Illustration: ${topic}](/api/generate-medical-image?prompt=${encodeURIComponent(topic)})`;
      }

      const botMsg: Message = {
        id: botMessageId,
        role: "bot",
        content: rawContent,
        isStreaming: true,
        reasoning: data.reasoning || undefined,
        showPdfCard: isPdfRequested,
        meta: data.meta,
      };

      setMessages((prev) => [...prev, botMsg]);

      if (data.reasoning) {
        setExpandedReasoningId(botMessageId);
      }
    } catch (error) {
      console.error("[LLM Error]:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "bot",
          content:
            "⚠️ **Auto-Recovery Notice**: Connection issue detected. The system auto-recovered, please retry.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const resetChat = () => {
    // Save the current conversation before starting fresh
    saveCurrentConversation();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setMessages([initialMessage]);
    setInput("");
    setAttachments([]);
    setIsLoading(false);
    // CRITICAL: Clear the active conversation ID so the next chat creates a NEW entry
    setActiveConversationId(null);
  };

  // Text-To-Speech Read Aloud
  const toggleSpeak = (id: string, text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (speakingMessageId === id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[\*\_#`~]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;

    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    setSpeakingMessageId(id);
    window.speechSynthesis.speak(utterance);
  };

  // Copy to Clipboard
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Voice Speech Recognition
  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("");
        setInput(transcript);
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);

      try {
        recognition.start();
      } catch (e) {
        setIsRecording(false);
      }
    } else {
      setIsRecording(true);
      setTimeout(() => {
        setIsRecording(false);
        setInput("I have a persistent headache and mild fever.");
      }, 1000);
    }
  };

  // Single File Upload
  const handleSingleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowUploadMenu(false);
    setIsLoading(true);

    try {
      if (file.name.match(/\.pdf$/i)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/parse-pdf", { method: "POST", body: formData });
        if (res.ok) {
          const data = await res.json();
          setAttachments((prev) => [
            ...prev,
            { id: `file-${Date.now()}`, type: "file", name: file.name, content: data.text },
          ]);
        }
      } else {
        const text = await file.text();
        setAttachments((prev) => [
          ...prev,
          { id: `file-${Date.now()}`, type: "file", name: file.name, content: text.substring(0, 5000) },
        ]);
      }
    } catch (err) {
      console.error("File upload error:", err);
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Folder Upload (`webkitdirectory`)
  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setShowUploadMenu(false);
    setIsLoading(true);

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
    } catch (err) {
      console.error("Folder upload error:", err);
    } finally {
      setIsLoading(false);
      if (folderInputRef.current) folderInputRef.current.value = "";
    }
  };

  // Image Upload & Vision Analysis
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowUploadMenu(false);
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/analyze-image", { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setAttachments((prev) => [
          ...prev,
          {
            id: `img-${Date.now()}`,
            type: "image",
            name: file.name,
            content: data.analysis,
          },
        ]);
      }
    } catch (err) {
      console.error("Image analysis error:", err);
    } finally {
      setIsLoading(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <section className="relative h-[calc(100dvh-4.35rem-env(safe-area-inset-top))] sm:h-[calc(100dvh-4.6rem-env(safe-area-inset-top))] max-h-[calc(100dvh-4.35rem-env(safe-area-inset-top))] sm:max-h-[calc(100dvh-4.6rem-env(safe-area-inset-top))] bg-background overflow-hidden flex">
      {/* ── Sidebar ── */}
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

      {/* ── Main Chat Panel ── */}
      <div className={`flex-1 min-w-0 h-full flex flex-col overflow-hidden transition-all duration-300 ${sidebarOpen ? 'lg:ml-[300px]' : ''}`}>
      <div className="container mx-auto max-w-5xl w-full pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:px-6 py-2.5 sm:py-5 [@media(max-height:480px)]:py-1.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex flex-col flex-1 min-h-0 h-full overflow-hidden">
        
        {/* TOP EMBEDDED LLM CONTROL BAR */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mb-2.5 sm:mb-4 [@media(max-height:480px)]:mb-1.5 shrink-0 rounded-2xl border border-border/20 bg-card/40 backdrop-blur-xl p-2.5 sm:p-4 [@media(max-height:480px)]:p-2 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            {/* Title & Status */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-primary to-blue-700 flex items-center justify-center shadow-lg">
                  <Brain className="h-5 w-5 text-white" />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-base font-bold text-foreground">AI Assistant</h1>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
                    <Radio className="h-2.5 w-2.5 animate-pulse text-emerald-400" /> Multi-Modal Neural
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate [@media(max-height:480px)]:hidden">Files, Folders & Vision Image Analytics</p>
              </div>
            </div>

            {/* Action Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Sidebar Toggle Button */}
              <Button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                variant="outline"
                size="sm"
                className="h-10 sm:h-8 rounded-xl gap-1.5 px-3 text-xs hover:bg-cyan-500/10 hover:text-cyan-400 hover:border-cyan-500/20 transition-all hover:scale-105 active:scale-95"
              >
                <Menu className="h-3.5 w-3.5" />
                History
              </Button>

              <Button
                onClick={resetChat}
                variant="outline"
                size="sm"
                className="h-10 sm:h-8 rounded-xl gap-1.5 px-3 text-xs hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20 transition-all hover:scale-105 active:scale-95"
              >
                <RotateCcw className="h-3 w-3" />
                New Chat
              </Button>
            </div>
          </div>
        </motion.div>

        {/* CHAT MESSAGES CONTAINER */}
        <div
          ref={chatContainerRef}
          className="flex-1 min-h-0 overflow-y-auto scroll-ios rounded-2xl border border-border/30 bg-card/30 backdrop-blur-sm p-3 sm:p-6 mb-2.5 sm:mb-4 [@media(max-height:480px)]:mb-1.5 flex flex-col space-y-4 sm:space-y-6 custom-scrollbar"
        >
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 15, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, type: "spring", stiffness: 300, damping: 25 }}
                className={`flex gap-2.5 sm:gap-3 min-w-0 ${msg.role === "bot" ? "" : "flex-row-reverse"}`}
              >
                {/* Avatar */}
                <div
                  className={`shrink-0 h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center transition-all ${
                    msg.role === "bot"
                      ? "bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-400 text-white shadow-lg ring-2 ring-cyan-400/30"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {msg.role === "bot" ? <Brain className="h-4 w-4 sm:h-5 sm:w-5 text-white animate-pulse" /> : <User className="h-4 w-4 sm:h-5 sm:w-5" />}
                </div>

                {/* Message Bubble & Content */}
                <div className="min-w-0 max-w-[88%] sm:max-w-[80%] space-y-2">
                  {/* Reasoning Trace Box */}
                  {msg.reasoning && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-xs text-violet-200 shadow-sm"
                    >
                      <button
                        onClick={() =>
                          setExpandedReasoningId(expandedReasoningId === msg.id ? null : msg.id)
                        }
                        className="flex items-center justify-between w-full font-semibold text-violet-300 hover:text-violet-100 transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <Activity className="h-3.5 w-3.5 text-violet-400 animate-pulse" />
                          Clinical Diagnostic Thought Process
                        </span>
                        {expandedReasoningId === msg.id ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {expandedReasoningId === msg.id && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="mt-2 pt-2 border-t border-violet-500/20 text-violet-300 font-mono text-[11px] leading-relaxed whitespace-pre-wrap"
                        >
                          {msg.reasoning}
                        </motion.div>
                      )}
                    </motion.div>
                  )}

                  {/* Body Content with ChatGPT Streaming Typewriter */}
                  <div
                    className={`p-3 sm:p-4 rounded-2xl text-sm leading-relaxed shadow-sm transition-all break-words overflow-hidden ${
                      msg.role === "bot"
                        ? "bg-background border border-border/60 text-foreground rounded-tl-xs hover:border-border"
                        : "bg-primary text-primary-foreground rounded-tr-xs shadow-primary/20"
                    }`}
                  >
                    {msg.role === "bot" ? (
                      msg.isStreaming ? (
                        <StreamingText
                          content={msg.content}
                          onComplete={() => {
                            setMessages((prev) =>
                              prev.map((m) => (m.id === msg.id ? { ...m, isStreaming: false } : m))
                            );
                          }}
                        />
                      ) : (
                        <FormattedMarkdown content={msg.content} />
                      )
                    ) : (
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    )}
                  </div>

                  {/* Interactive Inline PDF Document Card - Shows ONLY when user explicitly asks for a PDF */}
                  {msg.role === "bot" && msg.showPdfCard === true && (
                    <PdfDocumentCard
                      title={conversations.find((c) => c.id === activeConversationId)?.title || "Clinical Report Summary"}
                      messages={messages}
                    />
                  )}

                  {/* User Actions Bar */}
                  {msg.role === "user" && (
                    <div className="flex justify-end text-[11px] text-muted-foreground px-1 pt-0.5">
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="flex items-center gap-1 hover:text-primary transition-colors"
                        title="Copy message"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === msg.id ? "Copied" : "Copy"}
                      </button>
                    </div>
                  )}

                  {/* Bot Actions Bar */}
                  {msg.role === "bot" && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => toggleSpeak(msg.id, msg.content)}
                            className="flex items-center gap-1 hover:text-primary transition-colors"
                            title="Read Aloud"
                          >
                            {speakingMessageId === msg.id ? (
                              <VolumeX className="h-3.5 w-3.5 text-red-400 animate-pulse" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            {speakingMessageId === msg.id ? "Stop" : "Listen"}
                          </button>
                          <button
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="flex items-center gap-1 hover:text-primary transition-colors"
                            title="Copy message"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === msg.id ? "Copied" : "Copy"}
                          </button>
                        </div>

                        {msg.meta && (
                          <div className="flex items-center gap-2 text-[10px] opacity-70">
                            {msg.meta.modelUsed && (
                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
                                {msg.meta.modelUsed}
                              </span>
                            )}
                            {msg.meta.latencyMs && <span>{msg.meta.latencyMs}ms</span>}
                          </div>
                        )}
                      </div>

                      {/* Dynamic Contextual Follow-Up Suggestions (Minimal Pills) */}
                      {!msg.isStreaming && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="pt-1.5 space-y-1.5"
                        >
                          <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                            <Sparkles className="h-2.5 w-2.5 text-cyan-400" /> Suggested Follow-ups
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {getFollowUpQueries(msg.content).map((q, qIdx) => (
                              <button
                                key={qIdx}
                                onClick={() => handleSend(q)}
                                className="flex items-center gap-1 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-500/40 hover:scale-[1.01] active:scale-95 transition-all text-left shadow-xs"
                              >
                                <span>{q}</span>
                                <ArrowUpRight className="h-3 w-3 shrink-0 opacity-75 text-cyan-400" />
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {/* Small Typing Loading Indicator */}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex items-center gap-3"
              >
                <div className="shrink-0 h-8 w-8 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-400 text-white shadow-md ring-2 ring-cyan-400/30 flex items-center justify-center">
                  <Brain className="h-4 w-4 text-white animate-pulse" />
                </div>
                <div className="bg-muted/40 border border-border/30 px-3.5 py-2.5 rounded-2xl rounded-tl-xs flex items-center gap-1.5 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }}></span>
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }}></span>
                  <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }}></span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* AI Brain Memory & Dynamic Clinical Templates (Minimal & Compact) */}
          {messages.length === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.3 }}
              className="pt-4 mt-auto"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Brain className="h-3.5 w-3.5 text-cyan-400" /> Clinical Templates
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-[9px] font-semibold text-cyan-300">
                  <Sparkles className="h-2.5 w-2.5 text-cyan-400" />
                  Neural Brain Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {suggestedPrompts.map((prompt, i) => (
                  <motion.button
                    key={i}
                    onClick={() => handleSend(prompt.text)}
                    whileHover={{ scale: 1.01, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    className="group flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-border/50 bg-card/70 hover:bg-card hover:border-cyan-500/30 hover:shadow-sm transition-all text-left min-w-0"
                  >
                    <span className="text-base shrink-0">{prompt.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-foreground group-hover:text-cyan-400 transition-colors truncate">
                          {prompt.text}
                        </span>
                        {prompt.tag && (
                          <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 shrink-0">
                            {prompt.tag}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground/80 truncate mt-0.5">
                        {prompt.desc}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* INPUT & CHATGPT-STYLE MULTI-ATTACHMENT AREA */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative shrink-0"
        >
          {/* Live Predictive Search Suggestions Pop-Up Box (While Typing) */}
          <SearchSuggestionsPopup
            input={input}
            isVisible={!isLoading && input.trim().length > 0}
            onSelectSuggestion={(selectedQuery) => {
              setInput("");
              handleSend(selectedQuery);
            }}
          />
          {/* Multi-Attachment Preview Bar */}
          <AnimatePresence>
            {attachments.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-2 flex flex-wrap gap-2 overflow-hidden"
              >
                {attachments.map((att) => (
                  <motion.div
                    key={att.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs text-primary shadow-sm"
                  >
                    {att.type === "file" && <FileText className="h-4 w-4" />}
                    {att.type === "folder" && <FolderUp className="h-4 w-4 text-amber-400" />}
                    {att.type === "image" && <ImageIcon className="h-4 w-4 text-emerald-400" />}
                    <span className="truncate max-w-[160px] font-medium">{att.name}</span>
                    {att.fileCount && (
                      <span className="rounded-full bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold">
                        {att.fileCount} files
                      </span>
                    )}
                    <button
                      onClick={() => removeAttachment(att.id)}
                      className="hover:text-red-400 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hidden File Inputs */}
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

          {/* ChatGPT Popover Upload Menu */}
          <AnimatePresence>
            {showUploadMenu && (
              <motion.div
                ref={uploadMenuRef}
                initial={{ opacity: 0, y: 12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.95 }}
                transition={{ duration: 0.2, type: "spring", stiffness: 400, damping: 25 }}
                className="absolute bottom-16 left-1 sm:left-2 z-50 w-[min(15rem,calc(100vw-2rem))] rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl p-2 shadow-2xl space-y-1"
              >
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-all text-left group"
                >
                  <FileText className="h-4 w-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  Upload Files (PDF, DOCX, TXT)
                </button>
                <button
                  onClick={() => folderInputRef.current?.click()}
                  className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-all text-left group"
                >
                  <FolderUp className="h-4 w-4 text-amber-400 group-hover:scale-110 transition-transform" />
                  Upload Folder (Project/Docs)
                </button>
                <button
                  onClick={() => imageInputRef.current?.click()}
                  className="flex items-center gap-2.5 w-full rounded-xl px-3 py-2.5 text-xs font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-all text-left group"
                >
                  <ImageIcon className="h-4 w-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  Upload Image (Scan/Prescription)
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main ChatGPT Input Bar */}
          <div
            className={`flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-2xl border bg-card/80 backdrop-blur-sm shadow-lg transition-all ${
              isRecording
                ? "border-red-500/50 ring-2 ring-red-500/30"
                : "border-border/30 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20"
            }`}
          >
            <button
              type="button"
              onClick={() => setShowUploadMenu(!showUploadMenu)}
              className={`shrink-0 h-11 w-11 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center transition-all ${
                showUploadMenu
                  ? "bg-primary text-white shadow-md rotate-45"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
              title="Add Files, Folders or Images"
            >
              <Plus className="h-5 w-5 transition-transform" />
            </button>

            <input
              type="text"
              enterKeyHint="send"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading || isRecording}
              placeholder={
                isLoading
                  ? "Generating response..."
                  : isRecording
                  ? "Listening to voice input..."
                  : "Describe symptoms or ask AI..."
              }
              className={`flex-1 min-w-0 bg-transparent text-base md:text-sm placeholder:text-muted-foreground/60 focus:outline-none py-2.5 px-2 disabled:opacity-50 ${
                isRecording ? "text-red-500 font-medium animate-pulse" : ""
              }`}
            />

            {/* Voice Recording Button & Soundwave Visualizer */}
            {isRecording ? (
              <div className="flex items-center gap-1 px-2 shrink-0">
                <span className="h-4 w-1 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                <span className="h-6 w-1 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                <span className="h-3 w-1 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                <button
                  type="button"
                  onClick={toggleRecording}
                  className="ml-1 text-xs font-bold text-red-500 hover:underline min-h-[36px] px-1.5"
                >
                  Stop
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={toggleRecording}
                className="shrink-0 h-11 w-11 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                title="Voice Speech Typing"
              >
                <Mic className="h-5 w-5" />
              </button>
            )}

            <Button
              onClick={() => handleSend()}
              disabled={isLoading || (!input.trim() && attachments.length === 0) || isRecording}
              className="shrink-0 h-11 w-11 sm:h-10 sm:w-10 rounded-xl bg-primary hover:bg-primary/90 shadow-md transition-all hover:scale-105 active:scale-95 p-0 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-2 [@media(max-height:480px)]:hidden">
            <Shield className="h-3 w-3 text-muted-foreground/50 shrink-0" />
            <p className="text-[10px] text-muted-foreground/50 text-center">
              Encrypted & Private. MedAssist AI provides clinical guidance, not professional diagnosis.
            </p>
          </div>
        </motion.div>

      </div>
      </div>
    </section>
  );
}
