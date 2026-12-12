"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { MedicalImageCard } from "@/components/chat/medical-image-card";

interface Props {
  content: string;
}

export function FormattedMarkdown({ content }: Props) {
  if (!content) return null;

  const lines = content.split("\n");
  const formattedElements: React.ReactNode[] = [];
  let currentList: { type: "ul" | "ol"; items: string[] } | null = null;
  let currentTableRows: string[][] = [];
  let inCodeBlock = false;
  let codeBlockLines: string[] = [];

  const isTableRow = (trimmed: string) =>
    trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 2;

  const isSeparatorRow = (cells: string[]) =>
    cells.every((c) => /^:?-{2,}:?$/.test(c));

  const flushList = (keyPrefix: string) => {
    if (currentList && currentList.items.length > 0) {
      const ListTag = currentList.type;
      formattedElements.push(
        <ListTag
          key={`${keyPrefix}-list`}
          className={`my-2 space-y-1.5 pl-4 sm:pl-5 ${
            currentList.type === "ol"
              ? "list-decimal marker:text-primary/80 marker:font-semibold"
              : "list-disc marker:text-primary/70"
          }`}
        >
          {currentList.items.map((item, idx) => (
            <li key={idx} className="text-[14.5px] sm:text-[15px] leading-[1.65] pl-0.5">
              {renderInlineStyles(item)}
            </li>
          ))}
        </ListTag>
      );
      currentList = null;
    }
  };

  const flushCodeBlock = (keyPrefix: string) => {
    if (codeBlockLines.length > 0) {
      formattedElements.push(
        <pre
          key={`${keyPrefix}-code`}
          className="my-2.5 overflow-x-auto scroll-ios rounded-[10px] border border-border/50 bg-muted/50 px-3.5 py-2.5 text-xs font-mono leading-relaxed text-foreground/90"
        >
          <code>{codeBlockLines.join("\n")}</code>
        </pre>
      );
      codeBlockLines = [];
    }
  };

  const flushTable = (keyPrefix: string) => {
    if (currentTableRows.length > 0) {
      const hasHeader = currentTableRows.length >= 2 && isSeparatorRow(currentTableRows[1]);
      const headerCells = hasHeader ? currentTableRows[0] : null;
      const bodyRows = (hasHeader ? currentTableRows.slice(2) : currentTableRows).filter(
        (r) => !isSeparatorRow(r)
      );
      formattedElements.push(
        <div key={`${keyPrefix}-table`} className="my-3">
          {/* Mobile Stacked Card Layout — prevents single-letter narrow column wrapping */}
          <div className="sm:hidden space-y-2">
            {bodyRows.map((row, ri) => (
              <div
                key={ri}
                className="rounded-[10px] border border-border/60 bg-card/50 p-3 space-y-1.5"
              >
                {row[0] && (
                  <div className="text-[13.5px] font-semibold text-foreground leading-snug pb-1 border-b border-border/40">
                    {renderInlineStyles(row[0])}
                  </div>
                )}
                {row.slice(1).map((cell, ci) => {
                  const colLabel = headerCells?.[ci + 1];
                  if (!cell) return null;
                  return (
                    <div key={ci} className="text-[13px] leading-relaxed text-foreground/90">
                      {colLabel && (
                        <span className="font-medium text-muted-foreground mr-1.5">
                          {renderInlineStyles(colLabel)}:
                        </span>
                      )}
                      <span>{renderInlineStyles(cell)}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Structured Table */}
          <div className="hidden sm:block overflow-x-auto scroll-ios rounded-[10px] border border-border/60 bg-card/40">
            <table className="w-full text-left border-collapse text-[13px] leading-relaxed">
              {headerCells && (
                <thead className="bg-muted/60 border-b border-border/60">
                  <tr>
                    {headerCells.map((cell, ci) => (
                      <th key={ci} className="px-3.5 py-2.5 font-semibold text-foreground whitespace-nowrap">
                        {renderInlineStyles(cell)}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-border/40">
                {bodyRows.map((row, ri) => (
                  <tr key={ri} className="hover:bg-muted/20 transition-colors">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3.5 py-2.5 text-foreground/90 align-top">
                        {renderInlineStyles(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
      currentTableRows = [];
    }
  };

  lines.forEach((line, lineIdx) => {
    const trimmed = line.trim();

    // Fenced code blocks
    if (trimmed.startsWith("```")) {
      flushList(`code-${lineIdx}`);
      flushTable(`code-${lineIdx}`);
      if (inCodeBlock) {
        flushCodeBlock(`code-${lineIdx}`);
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      return;
    }

    if (isTableRow(trimmed)) {
      flushList(`tbl-${lineIdx}`);
      const cells = trimmed.slice(1, -1).split("|").map((c) => c.trim());
      currentTableRows.push(cells);
      return;
    }

    flushTable(`line-${lineIdx}`);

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
          <p key={`img-text-${lineIdx}`} className="my-1.5 text-[14.5px] sm:text-[15px] leading-[1.65] text-foreground">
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

    // Unordered bullet lists
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (currentList && currentList.type !== "ul") flushList(`sw-${lineIdx}`);
      if (!currentList) currentList = { type: "ul", items: [] };
      currentList.items.push(trimmed.substring(2));
      return;
    }

    // Numbered ordered lists
    if (/^\d+\.\s/.test(trimmed)) {
      if (currentList && currentList.type !== "ol") flushList(`sw-${lineIdx}`);
      if (!currentList) currentList = { type: "ol", items: [] };
      currentList.items.push(trimmed.replace(/^\d+\.\s/, ""));
      return;
    }

    flushList(`line-${lineIdx}`);

    if (trimmed === "") {
      formattedElements.push(<div key={`empty-${lineIdx}`} className="h-1.5" />);
      return;
    }

    // Horizontal dividers (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      formattedElements.push(<hr key={`hr-${lineIdx}`} className="my-3 border-border/50" />);
      return;
    }

    // Subheadings (####, #####, ######)
    const subHeadingMatch = trimmed.match(/^#{4,6}\s+(.+)$/);
    if (subHeadingMatch) {
      formattedElements.push(
        <h5 key={`h4-${lineIdx}`} className="mt-3 mb-1 text-[14.5px] sm:text-[15px] font-semibold text-foreground/95 flex items-center gap-1.5">
          {renderInlineStyles(subHeadingMatch[1])}
        </h5>
      );
      return;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      formattedElements.push(
        <h4 key={`h3-${lineIdx}`} className="mt-3.5 mb-1.5 text-[15.5px] sm:text-base font-semibold text-primary flex items-center gap-1.5">
          {renderInlineStyles(trimmed.substring(4))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      formattedElements.push(
        <h3 key={`h2-${lineIdx}`} className="mt-4 mb-2 text-[17px] sm:text-lg font-bold text-foreground tracking-tight border-b border-border/40 pb-1.5">
          {renderInlineStyles(trimmed.substring(3))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith("# ")) {
      formattedElements.push(
        <h2 key={`h1-${lineIdx}`} className="mt-4 mb-2 text-lg sm:text-xl font-bold text-foreground tracking-tight">
          {renderInlineStyles(trimmed.substring(2))}
        </h2>
      );
      return;
    }

    // Blockquotes
    if (trimmed.startsWith("> ")) {
      formattedElements.push(
        <blockquote key={`quote-${lineIdx}`} className="my-2 border-l-2 border-primary/60 bg-primary/5 pl-3 py-1.5 pr-2 rounded-r-lg text-sm italic text-foreground/90">
          {renderInlineStyles(trimmed.substring(2))}
        </blockquote>
      );
      return;
    }

    // Warnings / Alerts
    if (trimmed.includes("⚠️") || trimmed.toLowerCase().includes("warning:") || trimmed.toLowerCase().includes("disclaimer:")) {
      formattedElements.push(
        <div key={`alert-${lineIdx}`} className="my-2.5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400 mt-0.5" />
          <div>{renderInlineStyles(trimmed)}</div>
        </div>
      );
      return;
    }

    // Regular paragraph
    formattedElements.push(
      <p key={`p-${lineIdx}`} className="my-1.5 text-[14.5px] sm:text-[15px] leading-[1.65] text-foreground">
        {renderInlineStyles(line)}
      </p>
    );
  });

  flushList("final");
  flushTable("final");
  flushCodeBlock("final");

  return <div className="space-y-1 text-[14.5px] sm:text-[15px] leading-[1.65] break-words [overflow-wrap:anywhere]">{formattedElements}</div>;
}

/**
 * Inline Style Parser supporting **bold**, *italic*, `code`, and Clickable Markdown Links [text](url)
 */
function renderInlineStyles(text: string): React.ReactNode {
  if (typeof text !== "string" || !text) return null;

  // Split by markdown link [title](url), bold **text**, italic *text*, `code`, and <br> tags
  const parts = text.split(/(\[[^\]]+\]\((?:https?:\/\/|\/)[^\s)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|<br\s*\/?>)/gi);

  return parts.map((part, index) => {
    if (typeof part !== "string" || !part) return null;

    if (/^<br\s*\/?>$/i.test(part)) {
      return <br key={index} />;
    }

    // Check Markdown Link [Title](URL)
    if (part.startsWith("[") && part.includes("](")) {
      const closingBracketIdx = part.indexOf("](");
      if (closingBracketIdx > 1 && part.endsWith(")")) {
        const linkTitle = part.substring(1, closingBracketIdx);
        const linkUrl = part.substring(closingBracketIdx + 2, part.length - 1);
        const linkClass = "inline-flex items-center gap-1 text-primary hover:underline font-medium bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-[7px] text-[12px] mx-0.5 my-0.5 transition-colors hover:bg-primary/20 max-w-full break-words";

        if (linkUrl.startsWith("/")) {
          return (
            <Link key={index} href={linkUrl} className={linkClass}>
              <span>{linkTitle}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
            </Link>
          );
        }

        return (
          <a
            key={index}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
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

    if (part.startsWith("*") && part.endsWith("*") && !part.startsWith("**") && part.length > 2) {
      return (
        <em key={index} className="italic text-muted-foreground font-medium">
          {part.slice(1, -1)}
        </em>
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
