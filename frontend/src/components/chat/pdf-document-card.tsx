"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Download,
  Eye,
  Share2,
  Check,
  X,
  Sparkles,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { generateChatPDF } from "@/lib/pdf-generator";

interface PdfDocumentCardProps {
  title: string;
  messages: any[];
  timestamp?: string;
}

export function PdfDocumentCard({ title, messages, timestamp }: PdfDocumentCardProps) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isPreviewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPreviewOpen]);

  const cleanTitle = (title || "Clinical Consultation Summary").substring(0, 45);
  const dateStr = timestamp || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const refCode = useMemo(() => {
    const seed = `${cleanTitle.length}-${messages.length}-${cleanTitle.charCodeAt(0) || 77}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    return `MD-${hash.toString(36).toUpperCase().padStart(5, "0").slice(0, 5)}`;
  }, [cleanTitle, messages.length]);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await generateChatPDF(cleanTitle, messages);
    } catch (err) {
      console.error("PDF download error:", err);
    } finally {
      setTimeout(() => setIsDownloading(false), 800);
    }
  };

  const handleCopyShare = () => {
    navigator.clipboard.writeText(`[MedAssist AI Clinical Report: ${cleanTitle}] Ref #${refCode}`);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Modal Content Component
  const modalContent = (
    <AnimatePresence>
      {isPreviewOpen && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 overflow-hidden pointer-events-auto"
          role="dialog"
          aria-modal="true"
        >
          {/* Transparent Backdrop (NO Background Black Box!) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-transparent cursor-pointer"
            onClick={() => setIsPreviewOpen(false)}
          />

          {/* Fixed Position Widescreen Horizontal Rectangular Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, type: "spring", stiffness: 350, damping: 25 }}
            className="relative z-10 w-full max-w-4xl h-[80vh] max-h-[620px] flex flex-col bg-[#080e1a] border border-cyan-500/40 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.85)] overflow-hidden my-auto"
          >
            {/* Modal Header Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0d1627] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">{cleanTitle}.pdf</h3>
                  <p className="text-[10px] text-slate-400">Fixed Portal PDF Widescreen Preview • Ref #{refCode}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-500 transition-all shadow-md active:scale-95"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
                <button
                  onClick={() => setIsPreviewOpen(false)}
                  className="text-slate-400 hover:text-white hover:bg-white/10 p-1 rounded-lg transition-all"
                  title="Close preview"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Modal Document Body Preview (Scrollable Horizontal View) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#050811] custom-scrollbar">
              {/* Simulated Document Paper */}
              <div className="max-w-2xl mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 font-sans overflow-hidden">
                {/* Paper Header Banner */}
                <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white p-5 sm:p-6 flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">MedAssist AI</h1>
                    <p className="text-[11px] text-blue-200">Official Clinical Consultation Summary</p>
                  </div>
                  <div className="text-right text-[11px]">
                    <p className="font-semibold">REF: #{refCode}</p>
                    <p className="text-blue-200">{dateStr}</p>
                  </div>
                </div>

                {/* Paper Body Content */}
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Document Meta */}
                  <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-200 pb-3">
                    <div>
                      <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">Consultation Topic:</span>
                      <p className="font-semibold text-slate-800 text-xs mt-0.5">{cleanTitle}</p>
                    </div>
                    <div>
                      <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">Total Messages:</span>
                      <p className="font-semibold text-slate-800 text-xs mt-0.5">{messages.length} exchanges</p>
                    </div>
                  </div>

                  {/* Message Transcript Items */}
                  <div className="space-y-2.5">
                    <h4 className="text-[10px] font-bold text-blue-900 uppercase tracking-wider">Clinical Transcript</h4>
                    {messages.map((m, i) => (
                      <div
                        key={m.id || i}
                        className={`p-3 rounded-lg text-xs space-y-1 border ${
                          m.role === "user"
                            ? "bg-indigo-50/80 border-indigo-200 text-indigo-950"
                            : "bg-sky-50/80 border-sky-200 text-sky-950"
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-[10px]">
                          <span>{i + 1}. {m.role === "user" ? "PATIENT QUERY" : "MEDASSIST AI CLINICAL RESPONSE"}</span>
                          {m.meta?.modelUsed && <span className="text-[10px] opacity-75">Model: {m.meta.modelUsed}</span>}
                        </div>
                        {m.reasoning && (
                          <div className="p-2 rounded bg-purple-100/70 border border-purple-200 text-purple-900 text-[10px] font-mono whitespace-pre-wrap">
                            <strong>Diagnostic Thought Process:</strong>{"\n"}{m.reasoning}
                          </div>
                        )}
                        <div className="whitespace-pre-wrap leading-relaxed text-[11px]">
                          {(m.content || "").replace(/[\*\_#`~]/g, "")}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Paper Footer */}
                  <div className="border-t border-slate-200 pt-3 text-[9px] text-slate-500 text-center">
                    MedAssist AI Platform | Official Clinical Report #{refCode} | For Educational & Triage Reference Only.
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-white/10 px-4 py-2.5 bg-[#0d1627] flex items-center justify-between shrink-0">
              <span className="text-[10px] text-slate-400">
                Fixed position widescreen preview • Ready to save or print
              </span>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-semibold hover:from-cyan-500 hover:to-blue-500 transition-all shadow-md"
              >
                <Download className="h-3.5 w-3.5" /> Download PDF File
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* ── Sleek Horizontal Rectangular PDF Card in Chat Bubble ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-2.5 w-full max-w-2xl rounded-xl border border-cyan-500/30 bg-gradient-to-r from-[#0b1426] via-[#09101f] to-[#0c182b] p-3 shadow-lg shadow-cyan-500/5 ring-1 ring-cyan-500/20"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left Info Section */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 h-9 w-10 rounded-lg bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white shadow-md shadow-red-500/20">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-white tracking-wide truncate max-w-[200px] sm:max-w-[280px]">
                  {cleanTitle}.pdf
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-0.5 shrink-0">
                  <ShieldCheck className="h-2.5 w-2.5" /> VERIFIED
                </span>
              </div>
              <p className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                <span className="flex items-center gap-1">
                  <Clock className="h-2.5 w-2.5 text-cyan-400" /> {dateStr}
                </span>
                <span>•</span>
                <span>Ref #{refCode}</span>
                <span>•</span>
                <span className="text-cyan-300 font-semibold">{messages.length} Exchanges</span>
              </p>
            </div>
          </div>

          {/* Right Action Buttons Bar */}
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            {/* Download PDF Button */}
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-semibold hover:from-cyan-500 hover:to-blue-500 shadow-md shadow-cyan-600/20 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
            >
              <Download className={`h-3.5 w-3.5 ${isDownloading ? "animate-bounce" : ""}`} />
              {isDownloading ? "Generating..." : "Download PDF"}
            </button>

            {/* View PDF Button - Direct Instant Portal Modal View */}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsPreviewOpen(true);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 hover:text-white transition-all active:scale-[0.98]"
            >
              <Eye className="h-3.5 w-3.5 text-cyan-400" />
              View PDF
            </button>

            {/* Share / Copy Button */}
            <button
              onClick={handleCopyShare}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all"
              title="Share or Copy Reference"
            >
              {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Render Modal into document.body using React Portal for absolute stability */}
      {mounted && typeof document !== "undefined" ? createPortal(modalContent, document.body) : null}
    </>
  );
}
