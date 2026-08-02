"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ImageIcon,
  Download,
  RefreshCw,
  ExternalLink,
  Loader2,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Props {
  src: string;
  alt: string;
}

export function MedicalImageCard({ src, alt }: Props) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [variant, setVariant] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [isFitMode, setIsFitMode] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [totalVariants, setTotalVariants] = useState<number>(0);
  const prevBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadImage = useCallback(async (v: number) => {
    setStatus("loading");
    try {
      const timestamp = Date.now();
      const url = (v === 0 ? src : src + (src.includes("?") ? "&" : "?") + "variant=" + v) + (src.includes("?") ? "&" : "?") + "t=" + timestamp;
      
      const res = await fetch(url);
      if (!res.ok) throw new Error("Fetch failed");
      
      const total = res.headers.get("X-Total-Variants");
      setTotalVariants(total ? parseInt(total, 10) : 1);

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      
      setBlobUrl(objectUrl);
      setStatus("loaded");
      
      if (prevBlobUrlRef.current) {
        URL.revokeObjectURL(prevBlobUrlRef.current);
      }
      prevBlobUrlRef.current = objectUrl;
    } catch {
      setStatus("error");
    }
  }, [src]);

  useEffect(() => {
    loadImage(variant);
  }, [variant, loadImage]);

  useEffect(() => {
    return () => {
      if (prevBlobUrlRef.current) {
        URL.revokeObjectURL(prevBlobUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!zoomed) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(false);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleRegenerate();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [zoomed, totalVariants, variant]);

  const handleRegenerate = () => {
    if (totalVariants <= 1) return;
    setVariant((v) => (v + 1) % totalVariants);
  };

  const handlePrev = () => {
    if (totalVariants <= 1) return;
    setVariant((v) => (v - 1 + totalVariants) % totalVariants);
  };

  const handleDownload = async () => {
    if (!blobUrl) return;
    setDownloading(true);
    try {
      const a = document.createElement("a");
      a.href = blobUrl;
      const cleanAlt = alt.replace(/[^a-z0-9]/gi, "_").toLowerCase();
      a.download = `${cleanAlt}_variant${variant + 1}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error("Download error:", err);
    } finally {
      setDownloading(false);
    }
  };

  const originalUrl = src.includes("url=") 
    ? decodeURIComponent(src.split("url=")[1].split("&")[0]) 
    : src;

  const noVariantsAvailable = totalVariants <= 1;

  const renderZoomModal = () => {
    if (!zoomed || !mounted) return null;

    const modalContent = (
      <div 
        className="fixed inset-0 z-[99999] flex flex-col bg-black/95 backdrop-blur-2xl animate-in fade-in duration-200 select-none"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex shrink-0 items-center justify-between px-6 py-4 bg-black/80 border-b border-white/10 shadow-lg z-50">
          <div className="flex items-center gap-3 text-white text-base font-semibold truncate pr-4">
            <span className="truncate">{alt}</span>
            {totalVariants > 1 && (
              <span className="text-cyan-400 text-xs font-bold bg-cyan-500/20 px-3 py-1 rounded-full border border-cyan-500/30 shrink-0">
                Variant {variant + 1} of {totalVariants}
              </span>
            )}
          </div>
          
          <button
            onClick={() => setZoomed(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-200 hover:text-white border border-red-500/40 transition-all font-medium text-xs sm:text-sm active:scale-95 shrink-0"
            aria-label="Close zoom"
          >
            <X className="h-5 w-5" />
            <span>Close (ESC)</span>
          </button>
        </div>

        <div className={`relative flex-1 min-h-0 w-full bg-black/60 ${isFitMode ? "flex items-center justify-center p-4 sm:p-8" : "overflow-auto p-4 custom-scrollbar"}`}>
          {!noVariantsAvailable && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                className="fixed left-4 sm:left-6 top-1/2 -translate-y-1/2 z-[60] bg-black/70 hover:bg-cyan-600 text-white border border-white/20 hover:border-cyan-400 rounded-full p-3 sm:p-4 transition-all shadow-2xl backdrop-blur-md active:scale-95"
                title="Previous Image (Left Arrow)"
              >
                <ChevronLeft className="h-7 w-7 sm:h-8 sm:w-8" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleRegenerate(); }}
                className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-[60] bg-black/70 hover:bg-cyan-600 text-white border border-white/20 hover:border-cyan-400 rounded-full p-3 sm:p-4 transition-all shadow-2xl backdrop-blur-md active:scale-95"
                title="Next Image (Right Arrow)"
              >
                <ChevronRight className="h-7 w-7 sm:h-8 sm:w-8" />
              </button>
            </>
          )}

          {blobUrl && (
            <img
              src={blobUrl}
              alt={alt}
              className={`rounded-xl shadow-2xl transition-all duration-200 ${
                isFitMode 
                  ? "max-w-[85vw] max-h-[70vh] w-auto h-auto object-contain" 
                  : "max-w-none max-h-none m-auto"
              }`}
              draggable={false}
            />
          )}
        </div>

        <div className="flex shrink-0 items-center justify-center gap-3 sm:gap-6 px-4 py-4 bg-black/80 border-t border-white/10 shadow-lg z-50 flex-wrap">
          <button
            onClick={() => setIsFitMode(!isFitMode)}
            className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all border border-white/10"
          >
            {isFitMode ? (
              <>
                <Maximize2 className="h-4 w-4 text-cyan-400" />
                <span>Actual Size</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-4 w-4 text-cyan-400" />
                <span>Fit Screen</span>
              </>
            )}
          </button>
          <div className="w-px h-5 bg-white/20 hidden sm:block" />
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all border border-white/10 disabled:opacity-50"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-emerald-400" />}
            <span>Download</span>
          </button>
          {!noVariantsAvailable && (
            <>
              <div className="w-px h-5 bg-white/20 hidden sm:block" />
              <button
                onClick={handleRegenerate}
                className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-cyan-300 bg-white/10 hover:bg-cyan-500/20 px-4 py-2 rounded-xl transition-all border border-white/10 hover:border-cyan-500/40"
              >
                <RefreshCw className="h-4 w-4 text-cyan-400" />
                <span>Next ({variant + 1}/{totalVariants})</span>
              </button>
            </>
          )}
          <div className="w-px h-5 bg-white/20 hidden sm:block" />
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all border border-white/10"
          >
            <ExternalLink className="h-4 w-4 text-indigo-400" />
            <span>Open Original</span>
          </a>
        </div>
      </div>
    );

    return createPortal(modalContent, document.body);
  };

  return (
    <>
      <div className="my-3 overflow-hidden rounded-xl border border-cyan-500/20 bg-slate-900/60 shadow-lg transition-all hover:border-cyan-500/40 max-w-md">
        <div className="flex items-center justify-between border-b border-cyan-500/10 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-cyan-300">
          <div className="flex items-center gap-2 truncate">
            <ImageIcon className="h-4 w-4 text-cyan-400 shrink-0" />
            <span className="truncate">{alt}</span>
          </div>
          {totalVariants > 1 && (
            <span className="bg-cyan-500/10 px-2 py-0.5 rounded text-[11px] font-medium text-cyan-400 border border-cyan-500/20 shrink-0">
              Variant {variant + 1} of {totalVariants}
            </span>
          )}
        </div>

        <div className="relative aspect-video w-full bg-slate-950/80 flex items-center justify-center overflow-hidden group">
          {status === "loading" && (
            <div className="flex flex-col items-center gap-2 text-slate-400 text-xs p-4">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
              <span>Fetching medical image...</span>
            </div>
          )}
          {status === "error" && (
            <div className="flex flex-col items-center gap-2 text-rose-400 text-xs p-4 text-center">
              <AlertCircle className="h-6 w-6" />
              <span>Failed to load image</span>
              <button
                onClick={() => loadImage(variant)}
                className="mt-1 flex items-center gap-1 rounded bg-rose-500/10 px-2.5 py-1 text-rose-300 hover:bg-rose-500/20 transition-all border border-rose-500/20"
              >
                <RefreshCw className="h-3 w-3" /> Retry
              </button>
            </div>
          )}
          {status === "loaded" && blobUrl && (
            <>
              <img
                src={blobUrl}
                alt={alt}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
                onClick={() => setZoomed(true)}
              />
              <div 
                className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                onClick={() => setZoomed(true)}
              >
                <span className="bg-black/60 text-white text-xs font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-white/20 backdrop-blur-sm">
                  <ZoomIn className="h-3.5 w-3.5" /> Click to Zoom
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-cyan-500/10 bg-slate-900/90 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5">
            {!noVariantsAvailable && (
              <button
                onClick={handleRegenerate}
                disabled={status === "loading"}
                className="flex items-center gap-1 rounded-md bg-cyan-500/10 px-2.5 py-1.5 text-cyan-300 hover:bg-cyan-500/20 transition-all disabled:opacity-50 border border-cyan-500/20 font-medium"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${status === "loading" ? "animate-spin" : ""}`} />
                <span>Next</span>
              </button>
            )}
            <button
              onClick={() => setZoomed(true)}
              disabled={status !== "loaded"}
              className="flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1.5 text-slate-300 hover:bg-slate-700 hover:text-white transition-all disabled:opacity-50 border border-slate-700"
            >
              <ZoomIn className="h-3.5 w-3.5" />
              <span>Zoom</span>
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleDownload}
              disabled={status !== "loaded" || downloading}
              className="flex items-center gap-1 rounded-md bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white transition-all disabled:opacity-50 border border-slate-700"
            >
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            </button>
            <a
              href={originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 rounded-md bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white transition-all border border-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
      {renderZoomModal()}
    </>
  );
}
