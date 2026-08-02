"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Sparkles,
  Stethoscope,
  Pill,
  FileText,
  Activity,
  ArrowUpRight,
  ShieldAlert,
  BookOpen,
  Zap,
  CornerDownLeft,
} from "lucide-react";

interface Props {
  input: string;
  isVisible: boolean;
  onSelectSuggestion: (text: string) => void;
}

export function SearchSuggestionsPopup({ input, isVisible, onSelectSuggestion }: Props) {
  const [activeTab, setActiveTab] = useState<"all" | "symptoms" | "drugs" | "labs">("all");

  if (!isVisible || !input.trim()) return null;

  const text = input.trim();
  const lower = text.toLowerCase();

  // Detect input category dynamically
  const isSymptom = /symptom|pain|headache|fever|cough|rash|nausea|dizzy|chest|fatigue|sore|vomit|cramp/i.test(lower);
  const isDrug = /drug|medication|pill|dose|metformin|aspirin|lisinopril|ibuprofen|amoxicillin|statin|tylenol|antibiotic/i.test(lower);
  const isLab = /blood|lab|test|glucose|lipid|cholesterol|hemoglobin|cbc|thyroid|creatinine|report/i.test(lower);

  // Generate contextual suggestions dynamically
  const allSuggestions = [
    // Symptom Triage
    {
      category: "symptoms",
      badge: "Symptom Triage",
      badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      icon: Stethoscope,
      iconColor: "from-amber-500 to-orange-600",
      title: `Analyze symptoms: "${text}"`,
      desc: "AI triage analysis, severity rating & emergency red flags check",
      query: `Analyze my symptoms in detail: ${text}`,
    },
    {
      category: "symptoms",
      badge: "Clinical Risk",
      badgeColor: "bg-red-500/10 text-red-400 border-red-500/20",
      icon: ShieldAlert,
      iconColor: "from-red-500 to-rose-600",
      title: `Emergency warning signs for "${text}"`,
      desc: "Identify critical symptoms requiring immediate urgent care",
      query: `What emergency warning signs for ${text} require urgent medical care?`,
    },

    // Drug Safety & Interactions
    {
      category: "drugs",
      badge: "Drug Safety",
      badgeColor: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
      icon: Pill,
      iconColor: "from-cyan-500 to-blue-600",
      title: `Check drug interactions for "${text}"`,
      desc: "Cross-reference potential medication conflicts & side effects",
      query: `Check drug interactions and contraindications for ${text}`,
    },
    {
      category: "drugs",
      badge: "Pharmacology",
      badgeColor: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
      icon: BookOpen,
      iconColor: "from-indigo-500 to-violet-600",
      title: `Food & dietary conflicts with "${text}"`,
      desc: "Review meal timing, food interactions, and precautions",
      query: `What dietary restrictions or food interactions exist for ${text}?`,
    },

    // Lab Benchmarks
    {
      category: "labs",
      badge: "Lab Benchmark",
      badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      icon: FileText,
      iconColor: "from-emerald-500 to-teal-600",
      title: `Interpret lab results for "${text}"`,
      desc: "Evaluate blood test ranges against standard clinical benchmarks",
      query: `Interpret lab report findings for ${text} with normal reference ranges`,
    },

    // General Guidance
    {
      category: "all",
      badge: "Neural Clinical Insight",
      badgeColor: "bg-violet-500/10 text-violet-400 border-violet-500/20",
      icon: Sparkles,
      iconColor: "from-violet-500 to-fuchsia-600",
      title: `Clinical guidance on "${text}"`,
      desc: "Retrieve evidence-based medical dataset insights & recommendations",
      query: `Provide a comprehensive clinical overview of ${text}`,
    },
  ];

  // Filter based on detected input or active tab
  const filteredSuggestions = allSuggestions.filter((item) => {
    if (activeTab !== "all") {
      return item.category === activeTab || item.category === "all";
    }
    if (isSymptom && item.category === "symptoms") return true;
    if (isDrug && item.category === "drugs") return true;
    if (isLab && item.category === "labs") return true;
    return true;
  }).slice(0, 4);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="z-[90] mb-3 w-full rounded-2xl border border-cyan-500/30 bg-[#090d16]/95 backdrop-blur-2xl p-3 shadow-[0_0_35px_rgba(6,182,212,0.12)] space-y-2 ring-1 ring-cyan-500/20 overflow-hidden"
      >
        {/* Top Bar Header & Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-md">
              <Zap className="h-3 w-3 text-white animate-pulse" />
            </div>
            <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
              Predictive Clinical Intelligence
            </span>
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-lg border border-white/5">
            {(
              [
                { id: "all", label: "All" },
                { id: "symptoms", label: "Symptoms" },
                { id: "drugs", label: "Drugs" },
                { id: "labs", label: "Labs" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${
                  activeTab === tab.id
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Suggestion Item List */}
        <div className="space-y-1">
          {filteredSuggestions.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={idx}
                type="button"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15, delay: idx * 0.04 }}
                onClick={() => onSelectSuggestion(item.query)}
                className="flex items-center justify-between w-full p-2.5 rounded-xl hover:bg-gradient-to-r hover:from-cyan-500/10 hover:via-blue-500/5 hover:to-transparent border border-transparent hover:border-cyan-500/30 transition-all text-left group active:scale-[0.99]"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1 pr-2">
                  {/* Glowing Category Icon */}
                  <div
                    className={`shrink-0 h-8 w-8 rounded-xl bg-gradient-to-br ${item.iconColor} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform mt-0.5`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                        {item.title}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${item.badgeColor} shrink-0`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 group-hover:text-slate-300 transition-colors truncate">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 text-slate-500 group-hover:text-cyan-400 transition-colors">
                  <span className="text-[10px] font-medium hidden sm:inline opacity-0 group-hover:opacity-100 transition-opacity">
                    Ask AI
                  </span>
                  <ArrowUpRight className="h-4 w-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Footer Hint */}
        <div className="flex items-center justify-between px-2 pt-1 border-t border-white/5 text-[10px] text-slate-500">
          <span className="flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3 text-cyan-500/70" /> Select a suggestion or press Enter
          </span>
          <span className="text-cyan-400/80 font-medium">MedAssist Neural Search v2.0</span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
