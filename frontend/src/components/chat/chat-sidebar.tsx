"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  PanelLeft,
  Search,
  Trash2,
  ChevronLeft,
  Clock,
  MessageCircle,
  Star,
  StarOff,
  MoreHorizontal,
  HelpCircle,
  Brain,
  Pin,
  PinOff,
  Archive,
  ArchiveRestore,
  X,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  Pill,
  FileText,
  Shield,
  Download,
} from "lucide-react";
import { MedAssistGptLogo } from "@/components/chat/medassist-gpt-logo";

// ─── Types ───────────────────────────────────────────────────────────────────
export interface Conversation {
  id: string;
  title: string;
  preview: string;
  timestamp: Date;
  messageCount: number;
  starred: boolean;
  pinned: boolean;
  archived: boolean;
}

interface ChatSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewConversation: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onToggleStar: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onExportPDF: (id: string) => void;
}

// ─── Helper: Relative Time ───────────────────────────────────────────────────
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Helper: Group conversations by time period ──────────────────────────────
function groupConversations(conversations: Conversation[]) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const lastWeek = new Date(today.getTime() - 7 * 86400000);
  const lastMonth = new Date(today.getTime() - 30 * 86400000);

  const pinned: Conversation[] = [];
  const todayConvs: Conversation[] = [];
  const yesterdayConvs: Conversation[] = [];
  const lastWeekConvs: Conversation[] = [];
  const lastMonthConvs: Conversation[] = [];
  const olderConvs: Conversation[] = [];

  conversations.forEach((conv) => {
    if (conv.pinned) {
      pinned.push(conv);
      return;
    }
    const ts = conv.timestamp;
    if (ts >= today) todayConvs.push(conv);
    else if (ts >= yesterday) yesterdayConvs.push(conv);
    else if (ts >= lastWeek) lastWeekConvs.push(conv);
    else if (ts >= lastMonth) lastMonthConvs.push(conv);
    else olderConvs.push(conv);
  });

  const groups: { label: string; convs: Conversation[] }[] = [];
  if (pinned.length) groups.push({ label: "📌 Pinned", convs: pinned });
  if (todayConvs.length) groups.push({ label: "Today", convs: todayConvs });
  if (yesterdayConvs.length) groups.push({ label: "Yesterday", convs: yesterdayConvs });
  if (lastWeekConvs.length) groups.push({ label: "Previous 7 Days", convs: lastWeekConvs });
  if (lastMonthConvs.length) groups.push({ label: "Previous 30 Days", convs: lastMonthConvs });
  if (olderConvs.length) groups.push({ label: "Older", convs: olderConvs });
  return groups;
}

// ─── FAQ Data ────────────────────────────────────────────────────────────────
const faqItems = [
  {
    icon: Stethoscope,
    q: "What can MedAssist AI help me with?",
    a: "MedAssist AI can analyze symptoms, interpret lab reports, check drug interactions, review medical documents, and provide general health guidance. It supports text, file uploads, folder analysis, and medical image analysis.",
  },
  {
    icon: Shield,
    q: "Is my medical data safe and private?",
    a: "Yes. All conversations are stored locally on your device only (in browser localStorage). No medical data is sent to external servers beyond the AI processing API. Your data stays private and encrypted.",
  },
  {
    icon: Pill,
    q: "Can I check drug interactions?",
    a: "Absolutely! Type the names of two or more medications and ask about potential interactions. MedAssist AI will identify known conflicts, side effects, and precautions.",
  },
  {
    icon: FileText,
    q: "How do I upload lab reports or images?",
    a: "Click the '+' button in the chat input area. You can upload individual files (PDF, text), entire folders, or medical images. The AI will analyze and summarize the contents.",
  },
  {
    icon: MessageCircle,
    q: "How does conversation history work?",
    a: "Every conversation is auto-saved to your browser. You can access past conversations from the sidebar, star important ones, pin them to the top, or archive them for later reference.",
  },
  {
    icon: Brain,
    q: "Is this a replacement for my doctor?",
    a: "No. MedAssist AI provides clinical guidance and educational information, not professional medical diagnosis. Always consult a qualified healthcare provider for medical decisions.",
  },
];

// ─── Help & FAQ Modal Component ──────────────────────────────────────────────
function HelpModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative z-10 w-full max-w-lg max-h-[85vh] flex flex-col bg-[#0c1322] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0e1629] shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center shadow-lg">
              <HelpCircle className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Help & FAQ</h3>
              <p className="text-[10px] text-slate-400">Frequently Asked Questions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-white/10 p-1.5 rounded-lg transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* FAQ List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
          {faqItems.map((item, idx) => {
            const Icon = item.icon;
            const isExpanded = expandedIdx === idx;
            return (
              <div
                key={idx}
                className={`rounded-xl border transition-all ${
                  isExpanded
                    ? "bg-cyan-500/5 border-cyan-500/20"
                    : "bg-white/[0.02] border-white/5 hover:bg-white/[0.04]"
                }`}
              >
                <button
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                  className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
                >
                  <div className={`shrink-0 h-8 w-8 rounded-lg flex items-center justify-center ${
                    isExpanded ? "bg-cyan-500/20 text-cyan-400" : "bg-white/5 text-slate-400"
                  }`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className={`flex-1 text-xs font-semibold ${
                    isExpanded ? "text-cyan-200" : "text-slate-200"
                  }`}>
                    {item.q}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-cyan-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
                  )}
                </button>
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <p className="px-4 pb-4 text-xs text-slate-400 leading-relaxed pl-[3.75rem]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-white/5 px-6 py-3 bg-[#0e1629] shrink-0">
          <p className="text-[10px] text-slate-500 text-center">
            MedAssist AI v2.0 — For educational and guidance purposes only. Always consult a healthcare professional.
          </p>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Conversation Item Renderer ──────────────────────────────────────────────
function ConversationItem({
  conv,
  isActive,
  contextMenuId,
  setContextMenuId,
  onSelect,
  onDelete,
  onToggleStar,
  onTogglePin,
  onToggleArchive,
  onExportPDF,
}: {
  conv: Conversation;
  isActive: boolean;
  contextMenuId: string | null;
  setContextMenuId: (id: string | null) => void;
  onSelect: () => void;
  onDelete: () => void;
  onToggleStar: () => void;
  onTogglePin: () => void;
  onToggleArchive: () => void;
  onExportPDF: () => void;
}) {
  return (
    <div className="relative group/item">
      <button
        type="button"
        onClick={onSelect}
        className={`w-full text-left px-2.5 py-2.5 rounded-[9px] mb-0.5 transition-all duration-150 cursor-pointer touch-manipulation active:scale-[0.99] relative ${
          isActive
            ? "bg-white/[0.09] border border-white/10 shadow-xs"
            : "hover:bg-white/[0.05] border border-transparent"
        }`}
      >
        <div className="flex items-start gap-2.5 pr-7">
          <div className={`shrink-0 h-7 w-7 rounded-[7px] flex items-center justify-center mt-0.5 ${
            isActive ? "bg-primary/20 text-sky-400" : "bg-white/[0.04] text-slate-400"
          }`}>
            <MessageCircle className="h-3.5 w-3.5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              {isActive && <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />}
              <span className={`text-[12.5px] font-medium truncate block ${
                isActive ? "text-white" : "text-slate-200"
              }`}>
                {conv.title}
              </span>
              {conv.starred && <Star className="h-3 w-3 text-amber-400 fill-amber-400 shrink-0" />}
              {conv.archived && <Archive className="h-3 w-3 text-slate-500 shrink-0" />}
            </div>

            <div className="flex items-center gap-2 mt-0.5 text-[10.5px] text-slate-500">
              <span>{formatRelativeTime(conv.timestamp)}</span>
              <span>•</span>
              <span>{conv.messageCount} msgs</span>
            </div>
          </div>
        </div>
      </button>

      {/* Action Buttons */}
      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-100 lg:opacity-0 lg:group-hover/item:opacity-100 transition-opacity flex items-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setContextMenuId(contextMenuId === conv.id ? null : conv.id);
          }}
          className="p-2 rounded-[7px] text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer touch-manipulation"
          title="More options"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenuId === conv.id && (
          <motion.div
            data-context-menu
            initial={{ opacity: 0, scale: 0.94, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -4 }}
            transition={{ duration: 0.14 }}
            className="absolute right-2 top-10 z-50 w-48 bg-[#111827] border border-white/10 rounded-[10px] shadow-2xl overflow-hidden py-1"
          >
            <button
              onClick={(e) => { e.stopPropagation(); onToggleStar(); setContextMenuId(null); }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-slate-300 hover:bg-white/5 hover:text-white transition-all"
            >
              {conv.starred ? (
                <><StarOff className="h-3.5 w-3.5 text-amber-400" /> Unstar</>
              ) : (
                <><Star className="h-3.5 w-3.5 text-slate-400" /> Star Conversation</>
              )}
            </button>
            {!conv.archived && (
              <button
                onClick={(e) => { e.stopPropagation(); onTogglePin(); setContextMenuId(null); }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-slate-300 hover:bg-white/5 hover:text-white transition-all"
              >
                {conv.pinned ? (
                  <><PinOff className="h-3.5 w-3.5 text-cyan-400" /> Unpin</>
                ) : (
                  <><Pin className="h-3.5 w-3.5 text-slate-400" /> Pin to Top</>
                )}
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onToggleArchive(); setContextMenuId(null); }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-slate-300 hover:bg-white/5 hover:text-white transition-all"
            >
              {conv.archived ? (
                <><ArchiveRestore className="h-3.5 w-3.5 text-emerald-400" /> Unarchive</>
              ) : (
                <><Archive className="h-3.5 w-3.5 text-slate-400" /> Archive</>
              )}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onExportPDF(); setContextMenuId(null); }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-cyan-300 hover:bg-cyan-500/10 hover:text-cyan-200 transition-all font-medium"
            >
              <Download className="h-3.5 w-3.5 text-cyan-400" /> Export as PDF
            </button>
            <div className="h-px bg-white/5 mx-2" />
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); setContextMenuId(null); }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Sidebar Component ──────────────────────────────────────────────────
export function ChatSidebar({
  isOpen,
  onToggle,
  conversations,
  activeConversationId,
  onNewConversation,
  onSelectConversation,
  onDeleteConversation,
  onToggleStar,
  onTogglePin,
  onToggleArchive,
  onExportPDF,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [contextMenuId, setContextMenuId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Close context menu smoothly on tap/click outside
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target?.closest?.("[data-context-menu]")) return;
      setContextMenuId(null);
    };
    if (contextMenuId) {
      document.addEventListener("pointerdown", handlePointerDown);
      return () => document.removeEventListener("pointerdown", handlePointerDown);
    }
  }, [contextMenuId]);

  // Split active vs archived
  const activeConvs = conversations.filter((c) => !c.archived);
  const archivedConvs = conversations.filter((c) => c.archived);

  // Filter by search
  const displayConvs = showArchived ? archivedConvs : activeConvs;
  const filtered = searchQuery.trim()
    ? displayConvs.filter(
        (c) =>
          c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.preview.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : displayConvs;

  const grouped = groupConversations(filtered);

  return (
    <>
      {/* ── Mobile Backdrop ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden touch-manipulation"
            onClick={onToggle}
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar Panel (Antigravity / Vertical View) ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed left-0 top-0 bottom-0 z-50 w-[min(85vw,290px)] flex flex-col bg-[#0d1117] border-r border-white/[0.08] shadow-2xl pt-safe pb-safe pl-safe will-change-transform"
          >
            {/* ── Top Utility Icons Row (matching Image 3) ── */}
            <div className="flex items-center justify-between px-3.5 py-3 border-b border-white/[0.06] shrink-0">
              <div className="flex items-center gap-2">
                <MedAssistGptLogo size="md" />
                <span className="text-[13px] font-semibold text-slate-100">MedAssist GPT</span>
              </div>
              <button
                onClick={onToggle}
                className="text-slate-400 hover:text-white hover:bg-white/10 p-1.5 rounded-lg transition-colors"
                title="Close sidebar"
                aria-label="Close sidebar"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            </div>

            {/* ── Vertical Primary Actions (+ New Conversation, Archived, Help) ── */}
            <div className="px-2.5 pt-3 pb-2 space-y-1 shrink-0">
              {!showArchived ? (
                <button
                  onClick={onNewConversation}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-[13px] font-medium text-slate-100 transition-all active:scale-[0.99]"
                >
                  <Plus className="h-4 w-4 text-slate-300 shrink-0" />
                  <span>New Conversation</span>
                </button>
              ) : (
                <button
                  onClick={() => setShowArchived(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-[13px] font-medium text-slate-200 transition-all"
                >
                  <ChevronLeft className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Back to Chats</span>
                </button>
              )}

              <button
                onClick={() => setShowArchived(!showArchived)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                  showArchived
                    ? "bg-white/[0.08] text-white font-medium"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                }`}
              >
                <Archive className="h-4 w-4 text-slate-400 shrink-0" />
                <span>Archived Chats</span>
                {archivedConvs.length > 0 && (
                  <span className="ml-auto text-[10px] bg-white/10 px-1.5 py-0.5 rounded-md text-slate-400">
                    {archivedConvs.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setShowHelp(true)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
                <span>Help & FAQ</span>
              </button>
            </div>

            {/* ── Search Bar ── */}
            <div className="px-2.5 pb-2 shrink-0">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  enterKeyHint="search"
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={showArchived ? "Search archived..." : "Search conversations..."}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.07] text-base md:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-white/20 transition-colors"
                />
              </div>
            </div>

            {/* ── Conversation List ── */}
            <div className="flex-1 overflow-y-auto scroll-ios px-2 pb-4 custom-scrollbar min-h-0 border-t border-white/[0.05] pt-2">
              {grouped.length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                  <div className="h-11 w-11 rounded-xl bg-white/[0.04] flex items-center justify-center mb-3">
                    {showArchived ? (
                      <Archive className="h-5 w-5 text-slate-500" />
                    ) : (
                      <MessageCircle className="h-5 w-5 text-slate-500" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-400 mb-1">
                    {showArchived ? "No archived chats" : "No conversations yet"}
                  </p>
                </div>
              )}

              {grouped.map((group) => (
                <div key={group.label} className="mb-2.5">
                  <div className="px-2 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    {group.label}
                  </div>

                  {group.convs.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conv={conv}
                      isActive={activeConversationId === conv.id}
                      contextMenuId={contextMenuId}
                      setContextMenuId={setContextMenuId}
                      onSelect={() => onSelectConversation(conv.id)}
                      onDelete={() => onDeleteConversation(conv.id)}
                      onToggleStar={() => onToggleStar(conv.id)}
                      onTogglePin={() => onTogglePin(conv.id)}
                      onToggleArchive={() => onToggleArchive(conv.id)}
                      onExportPDF={() => onExportPDF(conv.id)}
                    />
                  ))}
                </div>
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Help Modal ── */}
      <HelpModal isOpen={showHelp} onClose={() => setShowHelp(false)} />
    </>
  );
}
