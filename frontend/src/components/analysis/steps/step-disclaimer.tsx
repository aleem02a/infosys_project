"use client";

import React from "react";
import { ShieldAlert, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import Link from "next/link";

export function StepDisclaimer({ onAccept }: { onAccept: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex flex-col items-center justify-center p-4 sm:p-10 md:p-12 text-center h-full max-w-2xl mx-auto"
    >
      {/* Animated Glowing Shield Icon */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 300, damping: 20 }}
        className="relative mb-6"
      >
        <div className="absolute -inset-2 rounded-full bg-primary/20 blur-md animate-pulse" />
        <div className="relative w-18 h-18 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent text-primary border border-primary/30 flex items-center justify-center shadow-lg shadow-primary/10">
          <ShieldAlert className="w-9 h-9 text-primary drop-shadow-sm" />
        </div>
      </motion.div>
      
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-4 text-foreground">
        Medical Disclaimer
      </h2>
      
      <div className="bg-card/70 backdrop-blur-md p-4 sm:p-6 rounded-2xl border border-border/60 text-left text-sm text-muted-foreground shadow-sm mb-6 sm:mb-8 space-y-3.5 leading-relaxed">
        <p className="text-foreground font-semibold flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-ping inline-block" />
          MedAssist AI is an artificial intelligence tool, not a doctor.
        </p>
        <p>
          The information, health scores, and potential disease predictions provided by this platform are for informational and educational purposes only. They do not constitute medical advice, diagnosis, or treatment.
        </p>
        <p className="text-xs text-amber-400/90 dark:text-amber-300/90 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
          ⚠️ If you are experiencing a medical emergency, severe pain, or life-threatening symptoms, please call your local emergency services (e.g., 911) immediately or visit the nearest emergency room.
        </p>
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
        <Link href="/dashboard" className="w-full sm:w-auto">
          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto rounded-xl px-6 font-medium hover:border-border hover:bg-muted/60 transition-all hover:scale-105 active:scale-95"
          >
            Cancel
          </Button>
        </Link>
        <Button
          size="lg"
          onClick={onAccept}
          className="w-full sm:w-auto rounded-xl px-7 font-bold bg-gradient-to-r from-blue-600 via-primary to-indigo-600 hover:from-blue-500 hover:via-primary hover:to-indigo-500 text-white shadow-lg shadow-primary/25 hover:shadow-primary/45 transition-all hover:scale-105 active:scale-95 gap-2"
        >
          <span>I Understand & Accept</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/button:translate-x-1" />
        </Button>
      </div>
    </motion.div>
  );
}
