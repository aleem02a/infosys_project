import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// A utility to load an image from an SVG string
const loadSvgImage = (svgString: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const encoded = encodeURIComponent(svgString);
    const dataUri = `data:image/svg+xml;utf8,${encoded}`;
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = dataUri;
  });
};

// Lucide Brain Icon SVG (White)
const brainSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/><path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/><path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/><path d="M3.477 10.896a4 4 0 0 1 .585-.396"/><path d="M19.938 10.5a4 4 0 0 1 .585.396"/><path d="M6 18a4 4 0 0 1-1.967-.516"/><path d="M19.967 17.484A4 4 0 0 1 18 18"/></svg>`;

export async function generateClinicalPDF(userProfile: any, reportData: any) {
  const doc = new jsPDF("p", "pt", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // ─── Colors Config ───
  const primaryColor: [number, number, number] = [30, 64, 175]; // Deep Blue
  const secondaryColor: [number, number, number] = [241, 245, 249]; // Slate 50
  const textColor: [number, number, number] = [30, 41, 59]; // Slate 800
  const mutedColor: [number, number, number] = [100, 116, 139]; // Slate 500
  const accentColor: [number, number, number] = [14, 165, 233]; // Sky Blue
  const margin = 40;
  let currentY = 0;

  // ─── Top Header Bar ───
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 80, 'F');
  
  // Load and Add Brain Logo
  try {
    const logoImg = await loadSvgImage(brainSvg);
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(logoImg, 0, 0, 40, 40);
      const pngDataUrl = canvas.toDataURL("image/png");
      doc.addImage(pngDataUrl, "PNG", margin, 20, 40, 40);
    }
  } catch (e) {
    console.error("Failed to load logo", e);
    doc.setFillColor(255, 255, 255);
    doc.circle(margin + 20, 40, 20, 'F');
  }

  // Company Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text("MedAssist AI", margin + 50, 46);

  // Document Title (Right aligned)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("OFFICIAL CLINICAL REPORT", pageWidth - margin, 46, { align: "right" });

  currentY = 110;

  // ─── Report Metadata ───
  const generatedDate = reportData?.createdAt?.toDate 
    ? reportData.createdAt.toDate().toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' }) 
    : new Date().toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' });
  const reportId = (reportData?.id || "N/A").substring(0, 8).toUpperCase();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...mutedColor);
  doc.text(`DATE:`, margin, currentY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  doc.text(`${generatedDate}`, margin + 40, currentY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...mutedColor);
  doc.text(`REPORT ID:`, pageWidth - margin - 140, currentY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  doc.text(`#MD-${reportId}`, pageWidth - margin, currentY, { align: "right" });

  currentY += 30;

  // Helper function for section titles
  const drawSectionTitle = (title: string, y: number) => {
    doc.setFillColor(...secondaryColor);
    doc.rect(margin, y, pageWidth - (margin * 2), 25, 'F');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...primaryColor);
    doc.text(title, margin + 10, y + 17);
    return y + 35;
  };

  // ─── Patient Profile Section ───
  currentY = drawSectionTitle("PATIENT INFORMATION", currentY);
  
  const profileRows = [
    ["Name", userProfile?.displayName || "Anonymous Patient", "Age / Gender", `${userProfile?.age || 'N/A'} yrs / ${userProfile?.gender || 'N/A'}`],
    ["Blood Group", userProfile?.bloodType || "N/A", "Medical Conditions", (userProfile?.conditions || []).join(", ") || "None Reported"],
    ["Known Allergies", (userProfile?.allergies || []).join(", ") || "None Reported", "Emergency Contact", userProfile?.emergencyContact || "N/A"]
  ];

  autoTable(doc, {
    startY: currentY,
    body: profileRows,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 4, textColor: textColor },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: mutedColor, cellWidth: 100 },
      1: { cellWidth: 150 },
      2: { fontStyle: 'bold', textColor: mutedColor, cellWidth: 110 },
      3: { cellWidth: 150 },
    },
    margin: { left: margin, right: margin }
  });

  currentY = (doc as any).lastAutoTable.finalY + 20;

  // ─── Symptoms & Analysis ───
  if (reportData?.symptoms && reportData.symptoms.length > 0) {
    currentY = drawSectionTitle("REPORTED SYMPTOMS", currentY);
    
    const symptomRows = reportData.symptoms.map((s: any) => [
      s.name || "Symptom",
      s.severity || "Moderate",
      s.duration || "N/A",
      s.notes || "-"
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [["Symptom", "Severity", "Duration", "Clinical Notes"]],
      body: symptomRows,
      theme: 'striped',
      headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 6 },
      margin: { left: margin, right: margin }
    });

    currentY = (doc as any).lastAutoTable.finalY + 20;
  }

  // ─── AI Diagnostic Assessment ───
  if (reportData?.diagnosis || reportData?.summary) {
    currentY = drawSectionTitle("AI DIAGNOSTIC ASSESSMENT & TRIAGE", currentY);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...textColor);
    
    const assessmentText = reportData.diagnosis || reportData.summary || "No detailed summary available.";
    const splitText = doc.splitTextToSize(assessmentText, pageWidth - (margin * 2));
    
    doc.text(splitText, margin, currentY + 10);
    currentY += (splitText.length * 14) + 20;
  }

  // ─── Recommendations & Meds ───
  if (reportData?.recommendations || reportData?.medications) {
    currentY = drawSectionTitle("RECOMMENDED NEXT STEPS & MEDICATIONS", currentY);
    
    if (reportData.medications && reportData.medications.length > 0) {
      const medRows = reportData.medications.map((m: any) => [
        m.name, m.dosage || "-", m.frequency || "-", m.purpose || "-"
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [["Medication", "Dosage", "Frequency", "Purpose"]],
        body: medRows,
        theme: 'grid',
        headStyles: { fillColor: accentColor, textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 8.5, cellPadding: 5 },
        margin: { left: margin, right: margin }
      });

      currentY = (doc as any).lastAutoTable.finalY + 15;
    }

    if (reportData.recommendations) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9.5);
      doc.setTextColor(...textColor);
      const recText = doc.splitTextToSize(`Triage Guidance: ${reportData.recommendations}`, pageWidth - (margin * 2));
      doc.text(recText, margin, currentY + 10);
      currentY += (recText.length * 13) + 20;
    }
  }

  // ─── Footer ───
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(2);
    doc.line(0, pageHeight - 35, pageWidth, pageHeight - 35);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...mutedColor);
    doc.text(`MedAssist AI Platform | Confidential Medical Document | Ref #${reportId}`, margin, pageHeight - 18);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 18, { align: "right" });
  }

  doc.save(`MedAssist_Clinical_Report_${reportId}.pdf`);
}

/**
 * Helper to clean unicode/emojis and markdown for jsPDF ASCII Helvetica compatibility
 */
function cleanPdfText(text: string): string {
  if (!text) return "";
  return text
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F004}\u{1F0CF}\u{1F170}-\u{1F251}\u{200D}\u{FE0F}]/gu, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/#{1,6}\s+/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`{1,3}(.*?)`{1,3}/g, "$1")
    .replace(/^\s*[\-\*]\s+/gm, "  * ")
    .replace(/[^\x20-\x7E\n\r\t]/g, "")
    .trim();
}

/**
 * Parse Markdown table from content text
 */
function parseMarkdownTable(text: string): { headers: string[]; rows: string[][] } | null {
  if (!text || !text.includes("|")) return null;
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("|"));
  if (lines.length < 2) return null;

  const parseRow = (line: string) =>
    line.split("|").slice(1, -1).map((cell) => cleanPdfText(cell.trim()));

  const headers = parseRow(lines[0]);
  const dataLines = lines.slice(1).filter((l) => !l.includes("---"));
  const rows = dataLines.map(parseRow);

  if (headers.length === 0 || rows.length === 0) return null;
  return { headers, rows };
}

/**
 * Parse Flowchart / Diagram steps from text
 */
function parseFlowchartSteps(text: string): string[] | null {
  if (!text) return null;
  if (/(-->|->|=>|Step \d+:|Stage \d+:|Phase \d+:|Pathway:)/i.test(text)) {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => /(-->|->|=>|Step \d+:|Stage \d+:|Phase \d+:|Pathway:)/i.test(l) || /^\d+\.\s+/.test(l));
    if (lines.length > 0) {
      return lines.map((l) => cleanPdfText(l));
    }
  }
  return null;
}

/**
 * Extract URLs for clickable PDF hyperlinks
 */
function extractUrls(text: string): { url: string; index: number }[] {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches: { url: string; index: number }[] = [];
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    matches.push({ url: match[0], index: match.index });
  }
  return matches;
}

/**
 * Enhanced PDF generator for AI Assistant Chat Consultations with Rich Media:
 * - Images (Uploaded Scans/Drawings)
 * - AutoTable Markdown Tables
 * - Flowcharts & Triage Pathways
 * - Clickable Web Hyperlinks
 * - Best Clinical Color Themes & Labeling
 */
export async function generateChatPDF(title: string, messages: any[]) {
  const doc = new jsPDF("p", "pt", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Color Palette Config
  const primaryColor: [number, number, number] = [30, 64, 175]; // Deep Blue (#1e40af)
  const secondaryColor: [number, number, number] = [241, 245, 249]; // Slate 50
  const textColor: [number, number, number] = [30, 41, 59]; // Slate 800
  const mutedColor: [number, number, number] = [100, 116, 139]; // Slate 500
  const accentColor: [number, number, number] = [14, 165, 233]; // Sky Blue (#0ea5e9)
  const userBgColor: [number, number, number] = [238, 242, 255]; // Indigo 50
  const botBgColor: [number, number, number] = [240, 249, 255]; // Sky 50
  const linkColor: [number, number, number] = [2, 132, 199]; // Cyan Link
  const margin = 40;
  let currentY = 0;

  // ─── Header Bar ───
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 80, "F");

  // Logo
  try {
    const logoImg = await loadSvgImage(brainSvg);
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(logoImg, 0, 0, 40, 40);
      const pngDataUrl = canvas.toDataURL("image/png");
      doc.addImage(pngDataUrl, "PNG", margin, 20, 40, 40);
    }
  } catch (e) {
    doc.setFillColor(255, 255, 255);
    doc.circle(margin + 20, 40, 20, "F");
  }

  // Company Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text("MedAssist AI", margin + 50, 46);

  // Document Badge
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("FULL CLINICAL CONSULTATION REPORT", pageWidth - margin, 46, { align: "right" });

  currentY = 105;

  // ─── Meta Details ───
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const refId = `MD-REPORT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...mutedColor);
  doc.text("TOPIC:", margin, currentY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  const cleanTitle = cleanPdfText(title || "Clinical Query Session");
  doc.text(cleanTitle.substring(0, 50), margin + 48, currentY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...mutedColor);
  doc.text("DATE:", pageWidth - margin - 180, currentY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  doc.text(dateStr, pageWidth - margin, currentY, { align: "right" });

  currentY += 18;

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...mutedColor);
  doc.text("TOTAL EXCHANGES:", margin, currentY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  doc.text(`${messages.length} exchanges`, margin + 115, currentY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...mutedColor);
  doc.text("REF CODE:", pageWidth - margin - 180, currentY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  doc.text(`#${refId}`, pageWidth - margin, currentY, { align: "right" });

  currentY += 22;

  // Separator Line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 18;

  // Helper for Page Overflow
  const checkPageOverflow = (neededHeight: number) => {
    if (currentY + neededHeight > pageHeight - 60) {
      doc.addPage();
      currentY = margin + 10;
    }
  };

  // ─── Messages Loop ───
  for (let idx = 0; idx < messages.length; idx++) {
    const msg = messages[idx];
    const isUser = msg.role === "user";
    const roleTitle = isUser ? "PATIENT QUERY" : "MEDASSIST AI CLINICAL RESPONSE";
    const modelTag = msg.meta?.modelUsed ? ` [Model: ${msg.meta.modelUsed}]` : "";

    checkPageOverflow(45);

    // Role Badge Header
    doc.setFillColor(...(isUser ? primaryColor : accentColor));
    doc.rect(margin, currentY, pageWidth - margin * 2, 20, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`${idx + 1}. ${roleTitle}${modelTag}`, margin + 10, currentY + 14);
    currentY += 24;

    // ─── 1. RENDER ATTACHED IMAGES / SCANS ───
    if (msg.attachments && Array.isArray(msg.attachments)) {
      for (const att of msg.attachments) {
        if (att.type === "image" && att.content && att.content.startsWith("data:image")) {
          checkPageOverflow(140);
          try {
            const imgWidth = 180;
            const imgHeight = 110;
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(203, 213, 225);
            doc.roundedRect(margin, currentY, imgWidth + 20, imgHeight + 24, 6, 6, "FD");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(8);
            doc.setTextColor(...mutedColor);
            doc.text(`ATTACHED MEDICAL SCAN: ${cleanPdfText(att.name)}`, margin + 10, currentY + 12);

            doc.addImage(att.content, "PNG", margin + 10, currentY + 16, imgWidth, imgHeight);
            currentY += imgHeight + 32;
          } catch (err) {
            console.error("Error adding image to PDF:", err);
          }
        }
      }
    }

    // ─── 2. REASONING TRACE BOX ───
    if (!isUser && msg.reasoning) {
      const cleanReasoning = cleanPdfText(msg.reasoning);
      if (cleanReasoning) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);

        const splitReasoning = doc.splitTextToSize(`Clinical Diagnostic Reasoning:\n${cleanReasoning}`, pageWidth - margin * 2 - 20);
        const rBoxHeight = splitReasoning.length * 11 + 14;

        checkPageOverflow(rBoxHeight + 10);

        doc.setFillColor(243, 232, 255); // Purple tint
        doc.rect(margin, currentY, pageWidth - margin * 2, rBoxHeight, "F");
        doc.setTextColor(126, 34, 206);
        doc.text(splitReasoning, margin + 10, currentY + 12, { lineHeightFactor: 1.25 });
        currentY += rBoxHeight + 8;
      }
    }

    // ─── 3. MARKDOWN TABLE RENDER ───
    const markdownTable = parseMarkdownTable(msg.content);
    if (markdownTable) {
      checkPageOverflow(80);
      autoTable(doc, {
        startY: currentY,
        head: [markdownTable.headers],
        body: markdownTable.rows,
        theme: "grid",
        headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: "bold" },
        styles: { fontSize: 8.5, cellPadding: 5, textColor: textColor },
        margin: { left: margin, right: margin },
      });
      currentY = (doc as any).lastAutoTable.finalY + 14;
    }

    // ─── 4. FLOWCHART / DIAGRAM RENDER ───
    const flowchartSteps = parseFlowchartSteps(msg.content);
    if (flowchartSteps && flowchartSteps.length > 0) {
      checkPageOverflow(flowchartSteps.length * 24 + 20);

      doc.setFillColor(240, 253, 250); // Emerald/Teal tint
      doc.setDrawColor(153, 246, 228);
      const diagramBoxHeight = flowchartSteps.length * 22 + 18;
      doc.roundedRect(margin, currentY, pageWidth - margin * 2, diagramBoxHeight, 6, 6, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 118, 110);
      doc.text("CLINICAL TRIAGE PATHWAY & DIAGRAM FLOW:", margin + 10, currentY + 14);

      let stepY = currentY + 28;
      flowchartSteps.forEach((step, sIdx) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(13, 148, 136);
        doc.text(`[Step ${sIdx + 1}] ${step}`, margin + 14, stepY);
        stepY += 20;
      });

      currentY += diagramBoxHeight + 12;
    }

    // ─── 5. MAIN TEXT CONTENT & CLICKABLE LINKS ───
    const cleanContent = cleanPdfText(msg.content);
    if (cleanContent && !markdownTable) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...textColor);

      const splitLines: string[] = doc.splitTextToSize(cleanContent, pageWidth - margin * 2 - 20);
      const lineHeight = 12;
      const contentHeight = splitLines.length * lineHeight + 16;

      // Extract URLs for Clickable Hyperlinks
      const urls = extractUrls(msg.content);

      if (currentY + contentHeight <= pageHeight - 60) {
        doc.setFillColor(...(isUser ? userBgColor : botBgColor));
        doc.setDrawColor(226, 232, 240);
        doc.rect(margin, currentY, pageWidth - margin * 2, contentHeight, "FD");
        doc.text(splitLines, margin + 10, currentY + 14, { lineHeightFactor: 1.3 });

        // Add Clickable Link Regions in PDF
        if (urls.length > 0) {
          urls.forEach((uItem) => {
            doc.setTextColor(...linkColor);
            doc.textWithLink(`[Link: ${uItem.url.substring(0, 40)}...]`, margin + 10, currentY + contentHeight - 4, { url: uItem.url });
          });
        }

        currentY += contentHeight + 16;
      } else {
        // Multi-page line rendering
        let lineIdx = 0;
        while (lineIdx < splitLines.length) {
          const availableSpace = pageHeight - 60 - currentY;
          const linesPerPage = Math.max(Math.floor((availableSpace - 16) / lineHeight), 1);
          const chunk = splitLines.slice(lineIdx, lineIdx + linesPerPage);
          const chunkHeight = chunk.length * lineHeight + 14;

          doc.setFillColor(...(isUser ? userBgColor : botBgColor));
          doc.setDrawColor(226, 232, 240);
          doc.rect(margin, currentY, pageWidth - margin * 2, chunkHeight, "FD");
          doc.text(chunk, margin + 10, currentY + 12, { lineHeightFactor: 1.3 });

          currentY += chunkHeight + 10;
          lineIdx += linesPerPage;

          if (lineIdx < splitLines.length) {
            doc.addPage();
            currentY = margin + 10;
          }
        }
        currentY += 8;
      }
    }
  }

  // ─── Footer for all pages ───
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(2);
    doc.line(0, pageHeight - 35, pageWidth, pageHeight - 35);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...mutedColor);
    doc.text(
      `MedAssist AI Platform | Official Clinical Summary #${refId} | For Educational & Triage Reference Only.`,
      margin,
      pageHeight - 18
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 18, { align: "right" });
  }

  const safeFilename = (cleanPdfText(title) || "MedAssist_Chat").replace(/[^a-zA-Z0-9]/g, "_").substring(0, 30);
  doc.save(`${safeFilename}_Clinical_Report.pdf`);
}
