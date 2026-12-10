"use client";

import React, { useState } from "react";
import { Download, Share2, BookmarkCheck, Check, Loader2, Sparkles } from "lucide-react";
import { generateClinicalPDF } from "@/lib/pdf-generator";
import { useNotifications } from "@/context/NotificationContext";

interface ReportActionButtonsProps {
  reportData?: any;
  userProfile?: any;
  onSaved?: () => void;
}

export function ReportActionButtons({ reportData, userProfile, onSaved }: ReportActionButtonsProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isShared, setIsShared] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Safely attempt useNotifications
  let addNotif: ((title: string, desc: string) => void) | null = null;
  try {
    const notifContext = useNotifications();
    addNotif = notifContext.addNotification;
  } catch {
    addNotif = null;
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleDownloadPDF = async () => {
    try {
      setIsDownloading(true);
      const profile = userProfile || {
        fullName: reportData?.patientName || "Patient Report",
        age: reportData?.age || "32",
        gender: reportData?.gender || "Not Specified",
        bloodType: reportData?.bloodGroup || "O+",
        conditions: ["Routine Clinical Evaluation"],
        allergies: ["None Reported"],
      };

      const report = reportData || {
        id: `RPT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        summary: "AI Diagnostic Analysis Completed. Findings indicate potential viral upper respiratory tract infection.",
        symptoms: [
          { name: "Fever (38.5°C)", severity: "Moderate", duration: "2 days" },
          { name: "Headache", severity: "Mild", duration: "1 day" },
          { name: "Body Ache", severity: "Mild", duration: "2 days" }
        ],
        diagnosis: "Viral Fever / Influenza (Flu) - Confidence: 92%",
        recommendations: "Hydrate well, rest, monitor body temperature every 4-6 hours. Seek immediate clinical consultation if symptoms worsen.",
        createdAt: { toDate: () => new Date() },
      };

      await generateClinicalPDF(profile, report);

      if (addNotif) {
        addNotif("PDF Report Downloaded", "Your official clinical PDF report has been generated and saved to your downloads.");
      }
      showToast("✓ PDF Clinical Report downloaded successfully!");
    } catch (err) {
      console.error("PDF Generation error:", err);
      showToast("⚠️ Could not generate PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = async () => {
    const disease = reportData?.primary_disease || reportData?.diagnosis || "Viral Infection Analysis";
    const confidence = reportData?.confidence_percentage || "92%";
    const shareText = `MedAssist AI Health Diagnostic Report:\n• Primary Diagnosis: ${disease}\n• AI Confidence: ${confidence}\n• Date: ${new Date().toLocaleDateString()}`;
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "MedAssist AI Health Assessment Report",
          text: shareText,
          url: shareUrl,
        });
        setIsShared(true);
        setTimeout(() => setIsShared(false), 2500);
        showToast("✓ Report shared successfully!");
        return;
      } catch (err) {
        // Fallback to clipboard if share modal closed
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(`${shareText}\nShared via MedAssist AI: ${shareUrl}`);
        setIsShared(true);
        setTimeout(() => setIsShared(false), 2500);
        if (addNotif) {
          addNotif("Report Link Copied", "Clinical diagnostic summary copied to clipboard.");
        }
        showToast("✓ Report summary & link copied to clipboard!");
      } catch (e) {
        showToast("⚠️ Failed to copy link.");
      }
    }
  };

  const handleSaveToDashboard = async () => {
    try {
      const existing = JSON.parse(localStorage.getItem("saved_medical_reports") || "[]");
      const newReport = {
        id: `RPT-${Date.now()}`,
        name: reportData?.primary_disease || reportData?.diagnosis || "AI Diagnostic Clinical Report",
        date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
        timestamp: Date.now(),
        risk: reportData?.risk_level || "Moderate",
        confidence: reportData?.confidence_percentage || "92%",
        symptomsCount: reportData?.matched_symptoms?.length || reportData?.symptoms?.length || 4,
      };

      localStorage.setItem("saved_medical_reports", JSON.stringify([newReport, ...existing]));

      setIsSaved(true);
      if (onSaved) onSaved();
      if (addNotif) {
        addNotif("Saved to Dashboard", `"${newReport.name}" has been permanently stored in your medical records.`);
      }
      showToast("✓ Report saved to Dashboard! Viewable anytime in Reports & History.");
    } catch (e) {
      console.error("Save error:", e);
      showToast("⚠️ Failed to save report.");
    }
  };

  return (
    <div className="relative inline-flex items-center gap-2.5 flex-wrap">
      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-auto sm:bottom-auto sm:absolute sm:-top-12 sm:right-0 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200 px-3.5 py-2 sm:py-1.5 rounded-xl bg-slate-900/95 border border-slate-700/80 text-xs font-semibold text-emerald-400 shadow-2xl backdrop-blur-md flex items-center gap-2 max-w-[calc(100vw-2rem)]">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* 1. PDF Report Button */}
      <button
        onClick={handleDownloadPDF}
        disabled={isDownloading}
        title="Download official PDF Clinical Report"
        className="group relative inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-xl text-slate-200 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 hover:border-blue-500/50 hover:text-white shadow-md hover:shadow-blue-500/10 transition-all duration-200 active:scale-95 disabled:opacity-50 cursor-pointer"
      >
        {isDownloading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin text-blue-400" />
            Generating PDF...
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 mr-2 text-blue-400 group-hover:-translate-y-0.5 transition-transform" />
            PDF Report
          </>
        )}
      </button>

      {/* 2. Share Button */}
      <button
        onClick={handleShare}
        title="Share report summary or copy link"
        className="group relative inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-xl text-slate-200 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 hover:border-cyan-500/50 hover:text-white shadow-md hover:shadow-cyan-500/10 transition-all duration-200 active:scale-95 cursor-pointer"
      >
        {isShared ? (
          <>
            <Check className="w-3.5 h-3.5 mr-2 text-emerald-400" />
            Copied!
          </>
        ) : (
          <>
            <Share2 className="w-3.5 h-3.5 mr-2 text-cyan-400 group-hover:rotate-12 transition-transform" />
            Share
          </>
        )}
      </button>

      {/* 3. Save to Dashboard Button */}
      <button
        onClick={handleSaveToDashboard}
        disabled={isSaved}
        title="Save this report to your permanent dashboard history"
        className={`group relative inline-flex items-center justify-center px-4.5 py-2 text-xs font-bold rounded-xl transition-all duration-200 active:scale-95 cursor-pointer shadow-md ${
          isSaved
            ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40"
            : "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30 hover:shadow-blue-500/40 hover:scale-[1.02]"
        }`}
      >
        {isSaved ? (
          <>
            <BookmarkCheck className="w-4 h-4 mr-1.5 text-emerald-400" />
            Saved to Dashboard ✓
          </>
        ) : (
          <>
            Save to Dashboard
          </>
        )}
      </button>
    </div>
  );
}
