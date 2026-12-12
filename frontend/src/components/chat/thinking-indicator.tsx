"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight } from "lucide-react";

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface ThinkingStep {
  id: string;
  label: string;
  detail: string;
}

/**
 * Generates dynamic, query-aware clinical thinking/analyzing steps.
 */
export function buildDynamicThinkingSteps(
  query: string,
  attachmentCount: number = 0
): ThinkingStep[] {
  const lower = (query || "").toLowerCase();
  const hasAttachments = attachmentCount > 0;
  const isPdf = /\b(pdf|report|export|download|document)\b/.test(lower);
  const isImage = /\b(image|diagram|illustration|anatomy|x-ray|scan|picture|draw|show me)\b/.test(lower);
  const isDrug = /\b(drug|medication|pill|dose|rx|interaction|medicine|side effect|antibiotic|ibuprofen|metformin|aspirin)\b/.test(lower);
  const isLab = /\b(lab|cbc|blood|glucose|cholesterol|lipid|thyroid|creatinine|hemoglobin|a1c)\b/.test(lower);
  const isSymptom = /\b(symptom|pain|headache|fever|cough|fatigue|rash|nausea|dizzy|triage|ache|cold|flu|throat)\b/.test(lower);
  const isMemory = /\b(memory|recall|history|past consultation|previous)\b/.test(lower);

  const step2: ThinkingStep = hasAttachments
    ? {
        id: "analyze-files",
        label: "Analyzing attached files",
        detail: `Scanning ${attachmentCount} attachment${attachmentCount > 1 ? "s" : ""}`,
      }
    : isDrug
    ? {
        id: "analyze-drug",
        label: "Checking pharmacology",
        detail: "Evaluating interactions & cautions",
      }
    : isLab
    ? {
        id: "analyze-lab",
        label: "Interpreting lab benchmarks",
        detail: "Comparing clinical reference ranges",
      }
    : isSymptom
    ? {
        id: "analyze-symptom",
        label: "Analyzing symptom profile",
        detail: "Evaluating causes & warning signs",
      }
    : isPdf
    ? {
        id: "analyze-pdf",
        label: "Structuring clinical PDF",
        detail: "Compiling consultation summary",
      }
    : isImage
    ? {
        id: "analyze-visual",
        label: "Preparing medical visual",
        detail: "Selecting anatomical illustration",
      }
    : isMemory
    ? {
        id: "analyze-memory",
        label: "Recalling session history",
        detail: "Retrieving past context",
      }
    : {
        id: "analyze-context",
        label: "Analyzing clinical context",
        detail: "Identifying relevant medical guidance",
      };

  return [
    { id: "understand", label: "Thinking", detail: "Parsing query intent" },
    step2,
    { id: "verify", label: "Cross-referencing guidelines", detail: "Matching CDC & NIH references" },
    { id: "synthesize", label: "Responding cleanly", detail: "Formatting mobile-friendly output" },
  ];
}

/**
 * Claude-inspired 3-point horizontal opacity/scale wave animation (zero vertical bounce)
 */
export function ClaudeThreeDots({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center gap-[3.5px] shrink-0 ${className}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-cyan-500 dark:bg-cyan-400 animate-claude-dot"
        style={{ animationDelay: "0ms" }}
      />
      <span
        className="h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-claude-dot"
        style={{ animationDelay: "180ms" }}
      />
      <span
        className="h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-blue-400 animate-claude-dot"
        style={{ animationDelay: "360ms" }}
      />
    </span>
  );
}

/**
 * Minimal Claude-style starburst glyph for completed thought header
 */
export function ClaudeStarburst({ className = "h-3.5 w-3.5" }: { className?: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${gradId})`} strokeWidth="2.1" strokeLinecap="round">
        <line x1="12" y1="2.5" x2="12" y2="8.2" />
        <line x1="12" y1="15.8" x2="12" y2="21.5" />
        <line x1="2.5" y1="12" x2="8.2" y2="12" />
        <line x1="15.8" y1="12" x2="21.5" y2="12" />
        <line x1="5.3" y1="5.3" x2="9.3" y2="9.3" />
        <line x1="14.7" y1="14.7" x2="18.7" y2="18.7" />
        <line x1="18.7" y1="5.3" x2="14.7" y2="9.3" />
        <line x1="9.3" y1="14.7" x2="5.3" y2="18.7" />
      </g>
      <circle cx="12" cy="12" r="1.6" fill={`url(#${gradId})`} />
    </svg>
  );
}

/**
 * Minimal Inline ChatGPT/Claude Thinking Status (no heavy boxes, left 3-point Claude animation)
 */
export function LiveThinkingBubble({
  steps,
  onProgress,
}: {
  steps: ThinkingStep[];
  onProgress?: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const onProgressRef = useRef(onProgress);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const start = Date.now();
    setActiveIndex(0);
    setElapsedMs(0);

    const timer = setInterval(() => {
      const diff = Date.now() - start;
      setElapsedMs(diff);
      if (diff >= 1900) setActiveIndex(Math.min(3, steps.length - 1));
      else if (diff >= 1000) setActiveIndex(Math.min(2, steps.length - 1));
      else if (diff >= 350) setActiveIndex(Math.min(1, steps.length - 1));
    }, 100);

    return () => clearInterval(timer);
  }, [steps]);

  useEffect(() => {
    onProgressRef.current?.();
  }, [activeIndex, expanded]);

  const currentStep = steps[activeIndex] || steps[0];
  const secondsDisplay = (elapsedMs / 1000).toFixed(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2, ease: SMOOTH_EASE }}
      className="w-full py-1"
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-2.5 rounded-full bg-muted/45 hover:bg-muted/70 border border-border/50 px-3 py-1.5 text-left transition-colors duration-150 cursor-pointer select-none"
      >
        <ClaudeThreeDots />
        <AnimatePresence mode="wait">
          <motion.span
            key={currentStep?.id || "thinking"}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.16, ease: SMOOTH_EASE }}
            className="text-xs font-medium text-foreground/90"
          >
            {currentStep?.label || "Thinking"}...
          </motion.span>
        </AnimatePresence>
        <span className="text-[11px] font-mono text-muted-foreground/80 tabular-nums">
          {secondsDisplay}s
        </span>
        <ChevronRight
          className={`h-3 w-3 text-muted-foreground transition-transform duration-200 ${
            expanded ? "rotate-90" : ""
          }`}
        />
      </motion.button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            className="overflow-hidden mt-2 ml-2 pl-3 border-l border-border/50 space-y-1.5"
          >
            {steps.slice(0, activeIndex + 1).map((step, idx) => {
              const isDone = idx < activeIndex;
              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                  className="flex items-center gap-2 text-[11px]"
                >
                  {isDone ? (
                    <Check className="h-3 w-3 text-emerald-500 shrink-0" strokeWidth={3} />
                  ) : (
                    <ClaudeThreeDots />
                  )}
                  <span className={isDone ? "text-muted-foreground" : "text-foreground font-medium"}>
                    {step.label}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/**
 * Clean Inline ChatGPT/Claude Thought Toggle ("Thought for 1.4s ▸")
 */
export function CompletedThoughtAccordion({
  durationMs,
  steps,
  reasoning,
}: {
  durationMs?: number;
  steps?: ThinkingStep[];
  reasoning?: string;
}) {
  const [open, setOpen] = useState(false);

  if ((!steps || steps.length === 0) && !reasoning) return null;

  const durationText = durationMs
    ? durationMs >= 1000
      ? `${(durationMs / 1000).toFixed(1)}s`
      : `${durationMs}ms`
    : "done";

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground transition-colors duration-150 py-1 px-1.5 -ml-1.5 rounded-md hover:bg-muted/40 cursor-pointer select-none"
      >
        <ClaudeStarburst className="h-3.5 w-3.5 shrink-0" />
        <span>Thought for {durationText}</span>
        <ChevronRight
          className={`h-3 w-3 opacity-75 transition-transform duration-200 ${
            open ? "rotate-90" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 ml-1 pl-3 border-l border-border/60 space-y-1.5 py-1">
              {steps && steps.length > 0 && (
                <div className="space-y-1">
                  {steps.map((step) => (
                    <div key={step.id} className="flex items-start gap-2 text-[11px] leading-snug">
                      <Check className="h-3 w-3 mt-0.5 text-emerald-500 shrink-0" strokeWidth={2.8} />
                      <span className="text-muted-foreground">
                        <strong className="font-medium text-foreground/85">{step.label}</strong> — {step.detail}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {reasoning && (
                <div className="rounded-lg border border-border/50 bg-muted/30 p-2 text-[11px] font-mono leading-relaxed text-muted-foreground whitespace-pre-wrap">
                  {reasoning}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
