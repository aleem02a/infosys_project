"use client";

import { useState } from "react";
import { AnalysisWizard } from "@/components/analysis/analysis-wizard";
import SymptomCheckerPage from "../symptom-checker/page";
import { Brain, Layers, ListFilter } from "lucide-react";

export default function AnalysisPage() {
  const [viewOption, setViewOption] = useState<"option2" | "option1">("option2");

  return (
    <div className="container max-w-6xl py-6 md:py-10 space-y-6">
      {/* Mode Switcher Bar */}
      <div className="glass-card rounded-2xl p-3 border border-border/50 flex flex-wrap items-center justify-between gap-3 shadow-md bg-card/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/15 flex items-center justify-center">
            <Brain className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">AI Health Analysis Mode</h2>
            <p className="text-[11px] text-muted-foreground">Toggle between Option 1 (All-in-One) and Option 2 (Step Wizard)</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-muted/50 p-1 rounded-xl border border-border/40 shrink-0">
          <button
            onClick={() => setViewOption("option1")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewOption === "option1"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-card/50"
            }`}
          >
            <ListFilter className="h-3.5 w-3.5" /> Option 1: AI Symptom Checker (All-in-One)
          </button>
          <button
            onClick={() => setViewOption("option2")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewOption === "option2"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-card/50"
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> Option 2: Step-by-Step Analysis Wizard
          </button>
        </div>
      </div>

      {/* Render Selected View */}
      {viewOption === "option2" ? (
        <>
          <div className="mb-6 text-center max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              AI Health Analysis Wizard
            </h1>
            <p className="text-muted-foreground text-sm">
              Complete this step-by-step assessment to receive a personalized disease prediction from our 200-Tree Random Forest ML Model.
            </p>
          </div>
          <AnalysisWizard />
        </>
      ) : (
        <SymptomCheckerPage />
      )}
    </div>
  );
}
