"use client";

import React from "react";
import { AlertTriangle, ExternalLink, ImageIcon } from "lucide-react";
import { MedicalImageCard } from "@/components/chat/medical-image-card";

interface Props {
  content: string;
}

export function FormattedMarkdown({ content }: Props) {
  if (!content) return null;

  const lines = content.split("\n");
  const formattedElements: React.ReactNode[] = [];
  let currentList: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (currentList.length > 0) {
      formattedElements.push(
        <ul key={`${keyPrefix}-list`} className="my-2 space-y-1.5 pl-4 list-disc marker:text-primary/70">
          {currentList.map((item, idx) => (
            <li key={idx} className="text-sm leading-relaxed">
              {renderInlineStyles(item)}
            </li>
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  lines.forEach((line, lineIdx) => {
    const trimmed = line.trim();

    // Check for Image Markdown ![alt](url) anywhere in the line
    const imgRegex = /!?\[(.*?)\]\((\/api\/generate-medical-image[^\s)]+|https?:\/\/[^\s)]+\.(?:png|jpg|jpeg|gif|webp|svg)[^\s)]*)\)/i;
    const directApiRegex = /(\/api\/generate-medical-image\?prompt=[^\s)]+)/i;

    const imgMatch = trimmed.match(imgRegex);
    const directMatch = !imgMatch ? trimmed.match(directApiRegex) : null;

    if (imgMatch || directMatch) {
      flushList(`img-${lineIdx}`);
      const altText = imgMatch ? (imgMatch[1] || "Medical Diagram") : "Medical Illustration";
      const srcUrl = imgMatch ? imgMatch[2] : (directMatch ? directMatch[1] : "");

      // If line has accompanying text before/after the image, render the text first
      const cleanLineText = trimmed.replace(imgRegex, "").replace(directApiRegex, "").trim();
      if (cleanLineText && cleanLineText.length > 2) {
        formattedElements.push(
          <p key={`img-text-${lineIdx}`} className="my-1 text-sm leading-relaxed text-foreground">
            {renderInlineStyles(cleanLineText)}
          </p>
        );
      }

      if (srcUrl) {
        formattedElements.push(
          <MedicalImageCard key={`img-${lineIdx}`} src={srcUrl} alt={altText} />
        );
      }
      return;
    }

    // Bullet lists
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      currentList.push(trimmed.substring(2));
      return;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      currentList.push(trimmed.replace(/^\d+\.\s/, ""));
      return;
    }

    flushList(`line-${lineIdx}`);

    if (trimmed === "") {
      formattedElements.push(<div key={`empty-${lineIdx}`} className="h-2" />);
      return;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      formattedElements.push(
        <h4 key={`h3-${lineIdx}`} className="mt-3 mb-1 text-base font-bold text-primary flex items-center gap-1.5">
          {renderInlineStyles(trimmed.substring(4))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      formattedElements.push(
        <h3 key={`h2-${lineIdx}`} className="mt-4 mb-2 text-lg font-extrabold text-foreground tracking-tight border-b border-border/40 pb-1">
          {renderInlineStyles(trimmed.substring(3))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith("# ")) {
      formattedElements.push(
        <h2 key={`h1-${lineIdx}`} className="mt-4 mb-2 text-xl font-black text-foreground">
          {renderInlineStyles(trimmed.substring(2))}
        </h2>
      );
      return;
    }

    // Warnings / Alerts
    if (trimmed.includes("⚠️") || trimmed.toLowerCase().includes("warning:") || trimmed.toLowerCase().includes("disclaimer:")) {
      formattedElements.push(
        <div key={`alert-${lineIdx}`} className="my-2.5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <div>{renderInlineStyles(trimmed)}</div>
        </div>
      );
      return;
    }

    // Regular paragraph
    formattedElements.push(
      <p key={`p-${lineIdx}`} className="my-1 text-sm leading-relaxed text-foreground">
        {renderInlineStyles(line)}
      </p>
    );
  });

  flushList("final");

  return <div className="space-y-1 text-sm break-words [overflow-wrap:anywhere]">{formattedElements}</div>;
}

/**
 * Inline Style Parser supporting **bold**, `code`, and Clickable Markdown Links [text](url)
 */
function renderInlineStyles(text: string): React.ReactNode {
  if (typeof text !== "string" || !text) return null;

  // Split by markdown link [title](url), bold **text**, and `code`
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g);

  return parts.map((part, index) => {
    if (typeof part !== "string" || !part) return null;

    // Check Markdown Link [Title](URL)
    if (part.startsWith("[") && part.includes("](")) {
      const closingBracketIdx = part.indexOf("](");
      if (closingBracketIdx > 1 && part.endsWith(")")) {
        const linkTitle = part.substring(1, closingBracketIdx);
        const linkUrl = part.substring(closingBracketIdx + 2, part.length - 1);
        return (
          <a
            key={index}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline font-semibold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-xs mx-0.5 transition-all hover:bg-primary/20"
          >
            <span>{linkTitle}</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
          </a>
        );
      }
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={index} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-primary font-semibold">
          {part.slice(1, -1)}
        </code>
      );
    }

    return part;
  });
}
