"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { RefreshCw, AlertTriangle, Copy, Check, ChevronDown, ChevronUp, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorNo: string;
  copied: boolean;
  showDetails: boolean;
}

function generateErrorNumber(): string {
  const prefix = "ERR";
  const randomHex = Math.floor(1000 + Math.random() * 9000).toString();
  const timeCode = (Date.now() % 10000).toString().padStart(4, "0");
  return `${prefix}-${randomHex}-${timeCode}`;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorNo: "ERR-0000-0000",
    copied: false,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { 
      hasError: true, 
      error,
      errorNo: generateErrorNumber(),
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`[Auto-Recovery ErrorBoundary ${this.state.errorNo}] Caught exception:`, error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  private handleCopyError = () => {
    const errorDetails = `Error No: ${this.state.errorNo}\nMessage: ${this.state.error?.message || "Unknown error"}\nTime: ${new Date().toISOString()}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(errorDetails);
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-[460px] flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
          {/* Glowing Animated Warning Icon */}
          <div className="relative mb-5 flex h-18 w-18 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30 shadow-lg shadow-amber-500/10">
            <div className="absolute -inset-1 rounded-2xl bg-amber-500/20 blur-md animate-pulse" />
            <AlertTriangle className="relative h-9 w-9 text-amber-400 drop-shadow-sm" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Something went wrong
          </h2>

          <p className="mt-2.5 max-w-md text-sm text-neutral-400 leading-relaxed">
            MedAssist AI Auto-Recovery activated. The system caught an unhandled application exception.
          </p>

          {/* Error Number / Reference Code Badge */}
          <div className="mt-4 flex items-center gap-2 bg-neutral-900/80 border border-neutral-700/60 px-3.5 py-1.5 rounded-xl text-xs font-mono text-neutral-300 shadow-sm">
            <span className="text-amber-400 font-bold uppercase tracking-wider">Error No:</span>
            <span className="font-semibold text-white">{this.state.errorNo}</span>
            <button
              onClick={this.handleCopyError}
              className="ml-1.5 flex items-center gap-1 text-[11px] text-neutral-400 hover:text-cyan-400 transition-colors p-1 rounded-md hover:bg-neutral-800"
              title="Copy Error Reference"
            >
              {this.state.copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-sans font-bold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="font-sans">Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Expandable Error Details */}
          {this.state.error?.message && (
            <div className="mt-3 max-w-lg w-full">
              <button
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                className="text-[11px] text-neutral-400 hover:text-neutral-200 flex items-center gap-1 mx-auto transition-colors font-medium"
              >
                {this.state.showDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {this.state.showDetails ? "Hide Error Diagnostic" : "View Error Diagnostic"}
              </button>

              {this.state.showDetails && (
                <div className="mt-2 p-3 rounded-xl bg-neutral-950/80 border border-neutral-800 text-left font-mono text-[11px] text-rose-300/90 overflow-x-auto max-h-32 shadow-inner">
                  {this.state.error.message}
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.location.href = "/dashboard";
                }
              }}
              variant="outline"
              className="gap-2 rounded-xl px-5 font-semibold text-neutral-200 hover:text-white transition-all hover:scale-105 active:scale-95"
            >
              <Home className="h-4 w-4" />
              Dashboard
            </Button>

            <Button
              onClick={this.handleReset}
              className="gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-primary to-indigo-600 px-6 font-bold text-white shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all hover:scale-105 active:scale-95"
            >
              <RefreshCw className="h-4 w-4 transition-transform group-hover:rotate-180 duration-500" />
              Auto-Recover & Retry
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
