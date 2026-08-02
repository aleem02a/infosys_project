import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#64748b"))

        # Running Header (pages 2+)
        if self._pageNumber > 1:
            self.drawString(54, 11 * 72 - 36, "MedAssist AI — Platform User Manual & Technical Specification")
            self.setStrokeColor(colors.HexColor("#e2e8f0"))
            self.setLineWidth(0.75)
            self.line(54, 11 * 72 - 42, 8.5 * 72 - 54, 11 * 72 - 42)

        # Running Footer (all pages)
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(8.5 * 72 - 54, 36, page_str)
        self.drawString(54, 36, "CONFIDENTIAL & PROPRIETARY — MEDASSIST AI SYSTEM DOCUMENTATION")
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.75)
        self.line(54, 48, 8.5 * 72 - 54, 48)

        self.restoreState()

def build_pdf(filename="MedAssist_AI_User_Guide_and_Technical_Architecture.pdf"):
    print(f"Generating PDF: {filename}...")
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()

    # Custom Color Palette
    PRIMARY = colors.HexColor("#0f172a")      # Dark Slate
    ACCENT = colors.HexColor("#0284c7")       # Cyan / Blue
    TEXT_DARK = colors.HexColor("#1e293b")    # Charcoal
    BG_LIGHT = colors.HexColor("#f8fafc")     # Cool Off-White
    BORDER_COLOR = colors.HexColor("#cbd5e1") # Soft Border

    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=28,
        textColor=PRIMARY,
        spaceAfter=6
    )

    subtitle_style = ParagraphStyle(
        "DocSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=12,
        leading=16,
        textColor=ACCENT,
        spaceAfter=15
    )

    h1_style = ParagraphStyle(
        "H1",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=19,
        textColor=PRIMARY,
        spaceBefore=14,
        spaceAfter=6
    )

    h2_style = ParagraphStyle(
        "H2",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=15,
        textColor=ACCENT,
        spaceBefore=10,
        spaceAfter=4
    )

    body_style = ParagraphStyle(
        "Body",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=TEXT_DARK,
        spaceAfter=6
    )

    bullet_style = ParagraphStyle(
        "Bullet",
        parent=body_style,
        leftIndent=12,
        firstLineIndent=-8,
        spaceAfter=4
    )

    code_style = ParagraphStyle(
        "Code",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=8,
        leading=10.5,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=4
    )

    elements = []

    # ── HEADER BANNER ──
    elements.append(Paragraph("🩺 MedAssist AI Platform", title_style))
    elements.append(Paragraph("Comprehensive User Operation Guide, Features, System Architecture & ML Methodology", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=2, color=ACCENT, spaceAfter=12))

    # Meta Table
    meta_data = [
        [Paragraph("<b>System Version:</b> 2.0 Enterprise", body_style), Paragraph("<b>Release Date:</b> July 2026", body_style)],
        [Paragraph("<b>Core Framework:</b> Next.js 16 + FastAPI ML Backend", body_style), Paragraph("<b>ML Model:</b> 200-Tree Random Forest (658 Classes)", body_style)]
    ]
    t_meta = Table(meta_data, colWidths=[250, 250])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_LIGHT),
        ('PADDING', (0, 0), (-1, -1), 6),
        ('BOX', (0, 0), (-1, -1), 1, BORDER_COLOR),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(t_meta)
    elements.append(Spacer(1, 14))

    # ── SECTION 1: HOW TO USE THE WEBSITE ──
    elements.append(Paragraph("1. How to Use the Website & User Interaction Guide", h1_style))
    elements.append(Paragraph(
        "MedAssist AI provides an intuitive, patient-centered diagnostic interface designed for simple navigation and fast clinical insights. Users interact with the platform through three primary modules:",
        body_style
    ))

    elements.append(Paragraph("<b>Step 1: Accessing the Platform</b>", h2_style))
    elements.append(Paragraph("Navigate to <code>http://localhost:6700</code> in any standard web browser to enter the MedAssist AI portal.", bullet_style))

    elements.append(Paragraph("<b>Step 2: AI Assistant Chat & Persistent Brain Memory</b>", h2_style))
    elements.append(Paragraph("• Open <b>/ai-assistant</b> from the navigation bar.", bullet_style))
    elements.append(Paragraph("• Select a clinical prompt pill (e.g. <i>Analyze Symptoms</i>, <i>Drug Interactions</i>, <i>Lab Report Summary</i>).", bullet_style))
    elements.append(Paragraph("• The AI Assistant remembers past patient conversations across sessions using its <b>Neural Brain Memory Engine</b>.", bullet_style))
    elements.append(Paragraph("• Type <i>'generate PDF'</i> at any time during chat to receive an interactive, downloadable clinical PDF report.", bullet_style))

    elements.append(Paragraph("<b>Step 3: AI Symptom Checker & Mode Options</b>", h2_style))
    elements.append(Paragraph("• Open <b>/dashboard/symptom-checker</b> or <b>/dashboard/analysis</b>.", bullet_style))
    elements.append(Paragraph("• Use the top <b>Mode Switcher Bar</b> to toggle between:", bullet_style))
    elements.append(Paragraph("    - <b>Option 1 (All-in-One Checker):</b> Single-page form with Patient Details, Symptom Selector, Duration/Severity slider, and Upload Reports button.", bullet_style))
    elements.append(Paragraph("    - <b>Option 2 (Step-by-Step Wizard):</b> 4-step guided assessment (Patient Info → Vitals → Lifestyle → Symptoms).", bullet_style))
    elements.append(Paragraph("• Click <b>'Upload Reports / Scans'</b> to attach PDF lab reports or image medical scans for automatic text extraction.", bullet_style))
    elements.append(Paragraph("• Click <b>'Analyze Symptoms'</b> to query the 200-Tree Random Forest Machine Learning backend.", bullet_style))
    elements.append(Spacer(1, 10))

    # ── SECTION 2: FEATURES, SERVICES & BENEFITS ──
    elements.append(Paragraph("2. Core Features, Services & Patient Benefits", h1_style))

    features_table_data = [
        [Paragraph("<b>Feature / Service</b>", body_style), Paragraph("<b>Description & Capability</b>", body_style), Paragraph("<b>Patient Benefit</b>", body_style)],
        [
            Paragraph("<b>200-Tree ML Model</b>", body_style),
            Paragraph("RandomForest Classifier trained on 60,000 samples across 658 disease classes & 377 symptom features.", body_style),
            Paragraph("Accurate multi-class differential diagnosis with Top-1, Top-3, & Top-5 rankings.", body_style)
        ],
        [
            Paragraph("<b>Neural Brain Memory</b>", body_style),
            Paragraph("Cross-session memory scanner aggregating historical chat logs from server JSON database.", body_style),
            Paragraph("Continuous care context without repeating medical history.", body_style)
        ],
        [
            Paragraph("<b>Dual Mode Switcher</b>", body_style),
            Paragraph("Seamless toggle between Option 1 (All-in-One) and Option 2 (Step-by-Step Wizard).", body_style),
            Paragraph("Flexible user experience tailored to user preference.", body_style)
        ],
        [
            Paragraph("<b>Report Parser & OCR</b>", body_style),
            Paragraph("PDF and Image parser extracting clinical text and pre-selecting symptom pills automatically.", body_style),
            Paragraph("Zero manual typing required for lab reports.", body_style)
        ],
        [
            Paragraph("<b>Rich Media PDF Engine</b>", body_style),
            Paragraph("React Portal modal generating styled PDF reports with autoTables, flowcharts, and links.", body_style),
            Paragraph("Instant printable summary for doctor consultations.", body_style)
        ]
    ]

    t_feat = Table(features_table_data, colWidths=[120, 230, 150])
    t_feat.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), PRIMARY),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('PADDING', (0, 0), (-1, -1), 5),
    ]))
    # Fix white text header
    for i in range(3):
        features_table_data[0][i] = Paragraph(f"<font color='white'><b>{['Feature / Service', 'Description & Capability', 'Patient Benefit'][i]}</b></font>", body_style)

    elements.append(t_feat)
    elements.append(Spacer(1, 14))

    # ── SECTION 3: FRAMEWORKS & TECH STACK ──
    elements.append(Paragraph("3. Frameworks, Tools & Technology Stack", h1_style))

    tech_data = [
        [Paragraph("<b>Layer</b>", body_style), Paragraph("<b>Technologies Used</b>", body_style)],
        [Paragraph("<b>Frontend Core</b>", body_style), Paragraph("Next.js 16 (App Router, Turbopack), React 19, TypeScript", body_style)],
        [Paragraph("<b>UI & Styling</b>", body_style), Paragraph("TailwindCSS, Glassmorphism, Framer Motion, Lucide React Icons", body_style)],
        [Paragraph("<b>ML Backend</b>", body_style), Paragraph("Python FastAPI, Scikit-learn, Joblib, Pandas, NumPy, Uvicorn (Port 8000)", body_style)],
        [Paragraph("<b>LLM & AI Engine</b>", body_style), Paragraph("Groq API (llama-3.3-70b-versatile) with Auto-Recovery Model Cascade", body_style)],
        [Paragraph("<b>PDF & Media</b>", body_style), Paragraph("jsPDF, jspdf-autotable, ReportLab, PDF2JSON, Canvas Vision API", body_style)],
        [Paragraph("<b>Data Storage</b>", body_style), Paragraph("Server-Side Public JSON Store (public/data/), Firebase Firestore", body_style)]
    ]

    t_tech = Table(tech_data, colWidths=[130, 370])
    t_tech.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), ACCENT),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('PADDING', (0, 0), (-1, -1), 5),
    ]))
    for i in range(2):
        tech_data[0][i] = Paragraph(f"<font color='white'><b>{['Layer', 'Technologies Used'][i]}</b></font>", body_style)

    elements.append(t_tech)
    elements.append(Spacer(1, 14))

    # ── SECTION 4: ML ALGORITHMS & METHODOLOGY ──
    elements.append(Paragraph("4. Machine Learning Methodology & Performance Results", h1_style))
    elements.append(Paragraph(
        "The core diagnostic prediction engine is powered by a <b>200-Tree Random Forest Classifier</b> trained on a dataset of <b>60,000 patient records</b> across <b>377 symptom features</b> and <b>658 disease categories</b>.",
        body_style
    ))

    ml_metrics_data = [
        [Paragraph("<b>Metric Name</b>", body_style), Paragraph("<b>Weighted Score</b>", body_style), Paragraph("<b>Macro Score</b>", body_style), Paragraph("<b>Description</b>", body_style)],
        [Paragraph("<b>Overall Accuracy</b>", body_style), Paragraph("<b>74.72%</b>", body_style), Paragraph("<b>74.72%</b>", body_style), Paragraph("Exact primary disease match", body_style)],
        [Paragraph("<b>Precision</b>", body_style), Paragraph("<b>78.99%</b>", body_style), Paragraph("<b>64.97%</b>", body_style), Paragraph("Low false positive rate", body_style)],
        [Paragraph("<b>Recall</b>", body_style), Paragraph("<b>74.72%</b>", body_style), Paragraph("<b>48.93%</b>", body_style), Paragraph("True positive sensitivity", body_style)],
        [Paragraph("<b>F1 Score</b>", body_style), Paragraph("<b>74.11%</b>", body_style), Paragraph("<b>53.01%</b>", body_style), Paragraph("Harmonic mean of precision & recall", body_style)],
        [Paragraph("🎯 <b>Top-1 Accuracy</b>", body_style), Paragraph("<b>74.72%</b>", body_style), Paragraph("-", body_style), Paragraph("Primary predicted condition", body_style)],
        [Paragraph("🎯 <b>Top-3 Accuracy</b>", body_style), Paragraph("<b>86.72%</b>", body_style), Paragraph("-", body_style), Paragraph("Disease present in top 3 ranks", body_style)],
        [Paragraph("🎯 <b>Top-5 Accuracy</b>", body_style), Paragraph("<b>89.83%</b>", body_style), Paragraph("-", body_style), Paragraph("Disease present in top 5 ranks", body_style)]
    ]

    t_ml = Table(ml_metrics_data, colWidths=[120, 100, 90, 190])
    t_ml.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), PRIMARY),
        ('GRID', (0, 0), (-1, -1), 0.5, BORDER_COLOR),
        ('PADDING', (0, 0), (-1, -1), 4.5),
    ]))
    for i in range(4):
        ml_metrics_data[0][i] = Paragraph(f"<font color='white'><b>{['Metric Name', 'Weighted Score', 'Macro Score', 'Description'][i]}</b></font>", body_style)

    elements.append(t_ml)
    elements.append(Spacer(1, 14))

    # ── SECTION 5: FOLDER STRUCTURE ──
    elements.append(Paragraph("5. Complete Project Folder Architecture", h1_style))

    folder_text = (
        "<b>D:\\infosys_project\\</b><br/>"
        "├── <b>frontend/</b> (Next.js 16 Web Application)<br/>"
        "│   ├── <b>src/app/</b> (App Router Pages & Next.js API Routes)<br/>"
        "│   │   ├── <b>(public)/ai-assistant/page.tsx</b> (AI Assistant & Chat)<br/>"
        "│   │   ├── <b>(dashboard)/dashboard/symptom-checker/page.tsx</b> (Dual Mode Option 1 & 2)<br/>"
        "│   │   ├── <b>(dashboard)/dashboard/analysis/page.tsx</b> (Step Wizard Page)<br/>"
        "│   │   └── <b>api/predict/route.ts</b> (Connects to Python ML Backend)<br/>"
        "│   ├── <b>src/components/chat/</b> (PDF Document Card, Sidebar, Suggestions)<br/>"
        "│   ├── <b>src/components/analysis/</b> (Wizard Steps & Result Dashboard)<br/>"
        "│   ├── <b>src/lib/brain-memory.ts</b> (Cross-Session Memory Scanner)<br/>"
        "│   ├── <b>src/lib/pdf-generator.ts</b> (Rich Media PDF Generator)<br/>"
        "│   └── <b>public/data/</b> (conversations.json & messages.json server DB)<br/>"
        "├── <b>ml_backend/</b> (Python FastAPI Microservice)<br/>"
        "│   ├── <b>app.py</b> (FastAPI predict endpoint on Port 8000)<br/>"
        "│   ├── <b>best_model.joblib</b> (Trained 200-Tree Random Forest)<br/>"
        "│   ├── <b>label_encoder.joblib</b> (Pickled LabelEncoder)<br/>"
        "│   └── <b>feature_names.json</b> (377 Feature Schema)<br/>"
        "└── <b>backend/</b> (Legacy Express API & Auth Services)<br/>"
    )

    t_fold = Table([[Paragraph(folder_text, code_style)]], colWidths=[500])
    t_fold.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), BG_LIGHT),
        ('BOX', (0, 0), (-1, -1), 1, BORDER_COLOR),
        ('PADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(t_fold)
    elements.append(Spacer(1, 14))

    # ── SECTION 6: DIAGNOSTIC FLOWCHARTS ──
    elements.append(Paragraph("6. Diagnostic Flowcharts & Interaction Pathways", h1_style))

    flowchart_text_1 = (
        "<b>[USER INPUT / REPORT UPLOAD]</b><br/>"
        "        ↓<br/>"
        "<b>[PDF/IMAGE PARSER OCR]</b> → <i>Auto-selects Symptom Pills</i><br/>"
        "        ↓<br/>"
        "<b>[OPTION SWITCHER: All-in-One vs Step Wizard]</b><br/>"
        "        ↓<br/>"
        "<b>[NEXT.JS API ROUTE: /api/predict]</b><br/>"
        "        ↓<br/>"
        "<b>[PYTHON FASTAPI ML BACKEND (Port 8000)]</b><br/>"
        "        ↓<br/>"
        "<b>[200-TREE RANDOM FOREST MODEL (658 Disease Classes)]</b><br/>"
        "        ↓<br/>"
        "<b>[TOP-5 DIFFERENTIAL DIAGNOSES + RISK LEVEL + URGENCY]</b><br/>"
        "        ↓<br/>"
        "<b>[INTERACTIVE REACT PORTAL PDF EXPORTER]</b>"
    )

    t_flow = Table([[Paragraph(flowchart_text_1, body_style)]], colWidths=[500])
    t_flow.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f0f9ff")),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#0284c7")),
        ('PADDING', (0, 0), (-1, -1), 10),
    ]))
    elements.append(t_flow)

    # Build Document
    doc.build(elements, canvasmaker=NumberedCanvas)
    print(f"Successfully generated PDF: {filename}")

if __name__ == "__main__":
    pdf_path = "MedAssist_AI_User_Guide_and_Technical_Architecture.pdf"
    build_pdf(pdf_path)
    # Copy to public folder so it can be served via web URL
    public_pdf_path = os.path.join(os.path.dirname(__file__), "..", "frontend", "public", pdf_path)
    if os.path.exists(os.path.dirname(public_pdf_path)):
        build_pdf(public_pdf_path)
