"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Database, Brain, CheckCircle2, Loader2, Sparkles, Zap } from "lucide-react";

interface Props {
  isVisible: boolean;
  queryText?: string;
}

interface Step {
  id: number;
  label: string;
  sublabel: string;
  icon: any;
}

const SEARCH_STEPS: Step[] = [
  {
    id: 1,
    label: "Ingesting & Parsing Query",
    sublabel: "Parsing multi-modal inputs & medical query terms...",
    icon: Search,
  },
  {
    id: 2,
    label: "Searching Medical Knowledge Base",
    sublabel: "Querying Ground Truth database & RAG index...",
    icon: Database,
  },
  {
    id: 3,
    label: "Neural Model Synthesis & Reasoning",
    sublabel: "Running clinical LLM inference & diagnostic checks...",
    icon: Brain,
  },
];

export function SearchProgressPopup({ isVisible, queryText }: Props) {
  const [currentStep, setCurrentStep] = useState(1);
  const [progressPercent, setProgressPercent] = useState(25);

  useEffect(() => {
    if (!isVisible) {
      setCurrentStep(1);
      setProgressPercent(25);
      return;
    }

    // Fast step progress animation
    const timer1 = setTimeout(() => {
      setCurrentStep(2);
      setProgressPercent(60);
    }, 400);

    const timer2 = setTimeout(() => {
      setCurrentStep(3);
      setProgressPercent(95);
    }, 1000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 15, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.96 }}
        transition={{ duration: 0.25, type: "spring", stiffness: 400, damping: 25 }}
        className="z-[100] mb-3 w-full rounded-2xl border-2 border-primary/50 bg-neutral-900/95 backdrop-blur-2xl p-4 shadow-2xl shadow-primary/20 ring-1 ring-primary/30"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-md">
              <Search className="h-4 w-4 animate-spin" />
              <span className="absolute inset-0 rounded-xl bg-primary/40 animate-ping"></span>
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                AI Medical Search Active <Zap className="h-3.5 w-3.5 text-amber-400 animate-bounce" />
              </h4>
              <p className="text-[11px] text-neutral-300 font-medium truncate max-w-[280px]">
                {queryText ? `"${queryText}"` : "Analyzing health inquiry..."}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-black text-primary bg-primary/20 border border-primary/30 px-2 py-0.5 rounded-lg">
            {progressPercent}%
          </span>
        </div>

        {/* Animated Progress Bar */}
        <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden mb-3.5">
          <motion.div
            className="h-full bg-gradient-to-r from-blue-500 via-primary to-indigo-500 rounded-full"
            initial={{ width: "15%" }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        </div>

        {/* Search Steps */}
        <div className="space-y-2">
          {SEARCH_STEPS.map((step) => {
            const isDone = currentStep > step.id;
            const isActive = currentStep === step.id;

            return (
              <div
                key={step.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-all ${
                  isActive
                    ? "bg-primary/20 border border-primary/60 text-white font-semibold shadow-sm"
                    : isDone
                    ? "bg-neutral-800/60 text-emerald-400"
                    : "opacity-40 text-neutral-400"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : isActive ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
                  ) : (
                    <step.icon className="h-4 w-4 shrink-0 opacity-50" />
                  )}
                  <div>
                    <p className={`font-bold ${isActive ? "text-white" : ""}`}>{step.label}</p>
                    <p className="text-[10px] opacity-80">{step.sublabel}</p>
                  </div>
                </div>
                {isDone && <span className="text-[10px] font-bold text-emerald-400">✓ Completed</span>}
              </div>
            );
          })}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
