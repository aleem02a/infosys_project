"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";
import {
  Brain, Activity, User, Heart, Info, ArrowRight, ShieldAlert,
  Loader2, CheckCircle2, AlertTriangle, Sparkles, RotateCcw,
  Thermometer, Droplet, Weight, Ruler, Stethoscope, Cigarette,
  Wine, Moon, Dumbbell, Pill, Clock, Zap, TrendingUp, Target,
  FileText, BarChart3
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, PieChart, Pie
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// ─── ML Feature Configuration ───

const SYMPTOMS_LIST = [
  "Fever", "Cough", "Fatigue", "Headache", "Chest Pain", "Vomiting",
  "Nausea", "Body Pain", "Breathlessness", "Chills", "Joint Pain",
  "Stomach Pain", "Sweating", "Loss of Appetite", "Dizziness",
  "Sore Throat", "Runny Nose", "Diarrhea", "Skin Rash", "Muscle Cramps",
  "Back Pain", "Numbness", "Wheezing", "Blurred Vision", "Constipation"
];

const CHRONIC_CONDITIONS = [
  "None", "Diabetes", "Hypertension", "Asthma", "Heart Disease",
  "Thyroid Disorder", "Arthritis", "COPD", "Kidney Disease", "Cancer"
];

const FAMILY_HISTORY_OPTIONS = [
  "None", "Diabetes", "Heart Disease", "Cancer", "Hypertension",
  "Stroke", "Alzheimer's", "Autoimmune Disease"
];

// ─── Helper ───

function calculateAge(dob: string): string {
  if (!dob) return "";
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return String(age);
}

function calculateBMI(h: string, w: string): number | null {
  const height = parseFloat(h);
  const weight = parseFloat(w);
  if (!height || !weight || height <= 0 || weight <= 0) return null;
  return Math.round((weight / ((height / 100) ** 2)) * 10) / 10;
}

// ─── Local ML Prediction Engine ───

interface PredictionResult {
  primaryDiagnosis: string;
  confidence: number;
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  predictions: { disease: string; probability: number; severity: number }[];
  radarData: { metric: string; value: number; fullMark: number }[];
  recommendations: string[];
  riskFactors: string[];
  protectiveFactors: string[];
}

function runLocalPrediction(input: {
  symptoms: string[];
  age: number;
  gender: string;
  bmi: number | null;
  bp_systolic: number;
  bp_diastolic: number;
  heartRate: number;
  temperature: number;
  bloodSugar: number;
  cholesterol: string;
  smoking: boolean;
  alcohol: boolean;
  exercise: string;
  sleep: number;
  stress: string;
  chronicConditions: string[];
  familyHistory: string[];
  severity: string;
  duration: string;
}): PredictionResult {
  const {
    symptoms, age, gender, bmi, bp_systolic, bp_diastolic,
    heartRate, temperature, bloodSugar, cholesterol, smoking,
    alcohol, exercise, sleep, stress, chronicConditions,
    familyHistory, severity, duration
  } = input;

  // ─── Disease Pattern Matching ───
  const patterns: { disease: string; matchSymptoms: string[]; riskFactors: string[]; baseSeverity: number }[] = [
    { disease: "Common Cold", matchSymptoms: ["Fever", "Cough", "Runny Nose", "Sore Throat", "Fatigue"], riskFactors: [], baseSeverity: 15 },
    { disease: "Influenza (Flu)", matchSymptoms: ["Fever", "Cough", "Body Pain", "Fatigue", "Chills", "Headache"], riskFactors: [], baseSeverity: 30 },
    { disease: "COVID-19", matchSymptoms: ["Fever", "Cough", "Breathlessness", "Fatigue", "Loss of Appetite", "Body Pain"], riskFactors: ["Diabetes", "Heart Disease", "COPD"], baseSeverity: 45 },
    { disease: "Dengue Fever", matchSymptoms: ["Fever", "Headache", "Body Pain", "Joint Pain", "Skin Rash", "Nausea"], riskFactors: [], baseSeverity: 55 },
    { disease: "Typhoid", matchSymptoms: ["Fever", "Headache", "Stomach Pain", "Fatigue", "Loss of Appetite", "Diarrhea"], riskFactors: [], baseSeverity: 50 },
    { disease: "Malaria", matchSymptoms: ["Fever", "Chills", "Sweating", "Headache", "Nausea", "Body Pain"], riskFactors: [], baseSeverity: 55 },
    { disease: "Gastritis", matchSymptoms: ["Stomach Pain", "Nausea", "Vomiting", "Loss of Appetite", "Bloating"], riskFactors: ["Alcohol"], baseSeverity: 25 },
    { disease: "Migraine", matchSymptoms: ["Headache", "Nausea", "Blurred Vision", "Dizziness", "Fatigue"], riskFactors: ["Stress"], baseSeverity: 30 },
    { disease: "Pneumonia", matchSymptoms: ["Fever", "Cough", "Breathlessness", "Chest Pain", "Chills", "Fatigue"], riskFactors: ["Asthma", "COPD", "Smoking"], baseSeverity: 60 },
    { disease: "Bronchitis", matchSymptoms: ["Cough", "Wheezing", "Breathlessness", "Chest Pain", "Fatigue"], riskFactors: ["Asthma", "Smoking"], baseSeverity: 40 },
    { disease: "Hypertension", matchSymptoms: ["Headache", "Dizziness", "Blurred Vision", "Chest Pain", "Breathlessness"], riskFactors: ["Heart Disease", "Diabetes", "Obesity"], baseSeverity: 50 },
    { disease: "Type 2 Diabetes", matchSymptoms: ["Fatigue", "Numbness", "Blurred Vision", "Loss of Appetite", "Dizziness"], riskFactors: ["Diabetes", "Obesity"], baseSeverity: 55 },
    { disease: "Arthritis", matchSymptoms: ["Joint Pain", "Body Pain", "Muscle Cramps", "Fatigue", "Numbness"], riskFactors: ["Arthritis"], baseSeverity: 35 },
    { disease: "Allergic Reaction", matchSymptoms: ["Skin Rash", "Wheezing", "Nausea", "Dizziness", "Breathlessness"], riskFactors: [], baseSeverity: 30 },
    { disease: "Anemia", matchSymptoms: ["Fatigue", "Dizziness", "Headache", "Breathlessness", "Numbness"], riskFactors: [], baseSeverity: 35 },
  ];

  // Score each disease
  const scored = patterns.map(pattern => {
    const matchCount = pattern.matchSymptoms.filter(s => symptoms.includes(s)).length;
    const matchRatio = matchCount / pattern.matchSymptoms.length;
    if (matchRatio === 0) return null;

    let probability = matchRatio * 75;

    // Age risk adjustments
    if (age > 60) probability += 5;
    if (age > 50 && ["Hypertension", "Type 2 Diabetes", "Heart Disease"].includes(pattern.disease)) probability += 8;
    if (age < 15 && ["Common Cold", "Dengue Fever", "Malaria"].includes(pattern.disease)) probability += 5;

    // BMI adjustments
    if (bmi && bmi > 30) { probability += 5; }
    if (bmi && bmi > 35 && ["Type 2 Diabetes", "Hypertension"].includes(pattern.disease)) probability += 8;

    // Vital signs
    if (bp_systolic > 140 && pattern.disease === "Hypertension") probability += 15;
    if (temperature > 101 && ["Dengue Fever", "Malaria", "Typhoid", "Pneumonia"].includes(pattern.disease)) probability += 10;
    if (bloodSugar > 140 && pattern.disease === "Type 2 Diabetes") probability += 15;
    if (heartRate > 100 && ["COVID-19", "Pneumonia"].includes(pattern.disease)) probability += 5;

    // Lifestyle
    if (smoking && ["Pneumonia", "Bronchitis", "COPD"].includes(pattern.disease)) probability += 10;
    if (alcohol && pattern.disease === "Gastritis") probability += 10;
    if (stress === "high" && ["Migraine", "Hypertension"].includes(pattern.disease)) probability += 8;
    if (sleep < 5 && ["Migraine", "Hypertension"].includes(pattern.disease)) probability += 5;

    // Chronic conditions & family history
    const conditionBoost = pattern.riskFactors.filter(rf => chronicConditions.includes(rf)).length * 8;
    const familyBoost = pattern.riskFactors.filter(rf => familyHistory.includes(rf)).length * 5;
    probability += conditionBoost + familyBoost;

    // Duration adjustment
    if (duration === "2weeks" || duration === "1month") probability += 5;

    // Severity adjustment
    if (severity === "severe") probability += 8;
    else if (severity === "mild") probability -= 5;

    // Cholesterol
    if (cholesterol === "high" && ["Hypertension", "Heart Disease"].includes(pattern.disease)) probability += 8;

    probability = Math.min(98, Math.max(5, probability));

    // Severity score
    let severityScore = pattern.baseSeverity + (severity === "severe" ? 20 : severity === "moderate" ? 10 : 0);
    if (age > 60) severityScore += 10;
    severityScore = Math.min(100, severityScore);

    return { disease: pattern.disease, probability: Math.round(probability), severity: severityScore };
  }).filter(Boolean) as { disease: string; probability: number; severity: number }[];

  scored.sort((a, b) => b.probability - a.probability);
  const topPredictions = scored.slice(0, 5);
  const primary = topPredictions[0] || { disease: "No Clear Match", probability: 0, severity: 0 };

  // Risk level
  let riskLevel: "Low" | "Medium" | "High" | "Critical" = "Low";
  if (primary.probability >= 80 && primary.severity >= 60) riskLevel = "Critical";
  else if (primary.probability >= 60 || primary.severity >= 50) riskLevel = "High";
  else if (primary.probability >= 35) riskLevel = "Medium";

  // Radar data
  const radarData = [
    { metric: "Symptom Match", value: Math.round((symptoms.length / 8) * 100), fullMark: 100 },
    { metric: "Vital Signs", value: Math.min(100, Math.round(((bp_systolic > 120 ? 25 : 0) + (temperature > 99 ? 25 : 0) + (heartRate > 90 ? 25 : 0) + (bloodSugar > 120 ? 25 : 0)))), fullMark: 100 },
    { metric: "Lifestyle Risk", value: Math.min(100, (smoking ? 30 : 0) + (alcohol ? 20 : 0) + (exercise === "none" ? 25 : exercise === "light" ? 10 : 0) + (sleep < 6 ? 25 : 0)), fullMark: 100 },
    { metric: "Age Factor", value: Math.min(100, age > 60 ? 80 : age > 45 ? 50 : age > 30 ? 25 : 10), fullMark: 100 },
    { metric: "History Risk", value: Math.min(100, chronicConditions.filter(c => c !== "None").length * 25 + familyHistory.filter(f => f !== "None").length * 15), fullMark: 100 },
    { metric: "Severity", value: severity === "severe" ? 90 : severity === "moderate" ? 55 : 20, fullMark: 100 },
  ];

  // Risk & protective factors
  const riskFactors: string[] = [];
  const protectiveFactors: string[] = [];

  if (age > 55) riskFactors.push(`Age (${age}) increases disease risk`);
  else protectiveFactors.push(`Younger age (${age}) is protective`);
  if (bmi && bmi > 30) riskFactors.push(`BMI ${bmi} indicates obesity`);
  else if (bmi && bmi >= 18.5 && bmi < 25) protectiveFactors.push(`Healthy BMI (${bmi})`);
  if (bp_systolic > 140) riskFactors.push(`High blood pressure (${bp_systolic}/${bp_diastolic})`);
  if (bloodSugar > 140) riskFactors.push(`Elevated blood sugar (${bloodSugar} mg/dL)`);
  if (smoking) riskFactors.push("Smoking increases respiratory disease risk");
  if (alcohol) riskFactors.push("Alcohol consumption impacts liver & digestive health");
  if (stress === "high") riskFactors.push("High stress level weakens immune response");
  if (sleep < 6) riskFactors.push(`Insufficient sleep (${sleep}h) impairs recovery`);
  if (exercise === "regular") protectiveFactors.push("Regular exercise strengthens immunity");
  if (sleep >= 7) protectiveFactors.push(`Good sleep (${sleep}h) aids recovery`);
  if (!smoking) protectiveFactors.push("Non-smoker");
  if (cholesterol === "normal") protectiveFactors.push("Normal cholesterol levels");
  chronicConditions.filter(c => c !== "None").forEach(c => riskFactors.push(`Pre-existing: ${c}`));
  familyHistory.filter(f => f !== "None").forEach(f => riskFactors.push(`Family history: ${f}`));

  // Recommendations
  const recommendations: string[] = [];
  if (riskLevel === "Critical" || riskLevel === "High") {
    recommendations.push("⚠️ Seek immediate medical consultation. Do not delay.");
  }
  if (primary.disease.includes("Dengue") || primary.disease.includes("Malaria")) {
    recommendations.push("Get a complete blood count (CBC) test immediately.");
  }
  if (temperature > 101) recommendations.push("Take antipyretic medication (Paracetamol) for high fever.");
  if (bp_systolic > 140) recommendations.push("Monitor blood pressure regularly. Reduce sodium intake.");
  if (bloodSugar > 140) recommendations.push("Get an HbA1c test. Limit sugar and refined carbs.");
  recommendations.push("Stay well hydrated — drink at least 8 glasses of water daily.");
  if (smoking) recommendations.push("Consider a smoking cessation program.");
  if (sleep < 6) recommendations.push("Aim for 7–8 hours of quality sleep each night.");
  if (exercise === "none") recommendations.push("Start with 30 minutes of light walking daily.");
  recommendations.push("Track symptoms daily. If they worsen within 48 hours, visit a hospital.");

  return {
    primaryDiagnosis: primary.disease,
    confidence: primary.probability,
    riskLevel,
    predictions: topPredictions,
    radarData,
    recommendations,
    riskFactors,
    protectiveFactors
  };
}

// ─── Component ───

export default function PredictionPage() {
  const { user, dbUser } = useAuth();
  const { addNotification } = useNotifications();

  // ─── Input State ───
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [patientInfo, setPatientInfo] = useState({
    name: "", age: "", gender: "male",
    weight: "", height: "",
  });
  const [vitals, setVitals] = useState({
    bp_systolic: "", bp_diastolic: "",
    heartRate: "", temperature: "",
    bloodSugar: "", cholesterol: "normal",
  });
  const [lifestyle, setLifestyle] = useState({
    smoking: false, alcohol: false,
    exercise: "moderate", sleep: "7", stress: "moderate",
  });
  const [chronicConditions, setChronicConditions] = useState<string[]>(["None"]);
  const [familyHistory, setFamilyHistory] = useState<string[]>(["None"]);
  const [severity, setSeverity] = useState("moderate");
  const [duration, setDuration] = useState("2-3days");

  // ─── Workflow State ───
  const [activeStep, setActiveStep] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);

  // ─── Auto-fill from Firebase ───
  useEffect(() => {
    if (dbUser) {
      setPatientInfo(prev => ({
        ...prev,
        name: dbUser.fullName || "",
        age: calculateAge(dbUser.personalInfo?.dob) || "",
        weight: dbUser.medicalProfile?.weight || "",
        height: dbUser.medicalProfile?.height || "",
      }));
      if (dbUser.medicalProfile?.conditions && dbUser.medicalProfile.conditions.trim()) {
        const conditions = dbUser.medicalProfile.conditions.split(",").map((c: string) => c.trim()).filter(Boolean);
        const matched = conditions.filter((c: string) => CHRONIC_CONDITIONS.includes(c));
        if (matched.length > 0) setChronicConditions(matched);
      }
    }
  }, [dbUser]);

  const bmi = useMemo(() => calculateBMI(patientInfo.height, patientInfo.weight), [patientInfo.height, patientInfo.weight]);

  const handleToggleSymptom = (sym: string) => {
    setSymptoms(prev => prev.includes(sym) ? prev.filter(s => s !== sym) : [...prev, sym]);
  };

  const handleToggleCondition = (cond: string) => {
    if (cond === "None") { setChronicConditions(["None"]); return; }
    setChronicConditions(prev => {
      const filtered = prev.filter(c => c !== "None");
      return filtered.includes(cond) ? filtered.filter(c => c !== cond) : [...filtered, cond];
    });
  };

  const handleToggleFamily = (fam: string) => {
    if (fam === "None") { setFamilyHistory(["None"]); return; }
    setFamilyHistory(prev => {
      const filtered = prev.filter(f => f !== "None");
      return filtered.includes(fam) ? filtered.filter(f => f !== fam) : [...filtered, fam];
    });
  };

  // ─── Run Prediction ───
  const handlePredict = async () => {
    setIsAnalyzing(true);
    setResult(null);
    setAnalysisProgress(0);

    // Animated progress
    for (let i = 0; i <= 100; i += 5) {
      setAnalysisProgress(i);
      await new Promise(r => setTimeout(r, 80));
    }

    const input = {
      symptoms,
      age: parseInt(patientInfo.age) || 30,
      gender: patientInfo.gender,
      bmi,
      bp_systolic: parseInt(vitals.bp_systolic) || 120,
      bp_diastolic: parseInt(vitals.bp_diastolic) || 80,
      heartRate: parseInt(vitals.heartRate) || 72,
      temperature: parseFloat(vitals.temperature) || 98.6,
      bloodSugar: parseInt(vitals.bloodSugar) || 100,
      cholesterol: vitals.cholesterol,
      smoking: lifestyle.smoking,
      alcohol: lifestyle.alcohol,
      exercise: lifestyle.exercise,
      sleep: parseInt(lifestyle.sleep) || 7,
      stress: lifestyle.stress,
      chronicConditions,
      familyHistory,
      severity,
      duration,
    };

    // Try backend first
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch("http://localhost:5000/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        
        // Generate the rich UI data locally (radar chart, recommendations, etc)
        const localResult = runLocalPrediction(input);
        
        // Map ML predictions to match frontend format
        const mappedPredictions = data.predictions?.map((p: any) => ({
          disease: p.disease,
          probability: Math.round(p.probability * 100),
          severity: Math.round(p.probability * 100)
        })) || [];

        // Merge ML predictions with local UI data
        const finalResult: PredictionResult = {
          ...localResult,
          primaryDiagnosis: mappedPredictions[0]?.disease || localResult.primaryDiagnosis,
          confidence: mappedPredictions[0]?.probability || localResult.confidence,
          riskLevel: data.riskLevel || localResult.riskLevel,
          predictions: mappedPredictions.length > 0 ? mappedPredictions : localResult.predictions,
        };

        setResult(finalResult);
        setIsAnalyzing(false);
        saveToFirebase(input, finalResult);
        addNotification("Prediction Complete", "Your AI disease prediction has been generated.");
        return;
      }
    } catch (err) {
      console.warn("Backend prediction failed, falling back to local ML", err);
    }

    // Local fallback
    const localResult = runLocalPrediction(input);
    setResult(localResult);
    setIsAnalyzing(false);
    saveToFirebase(input, localResult);
    addNotification("Prediction Complete", "Your AI disease prediction has been generated.");
  };

  const saveToFirebase = async (input: any, result: any) => {
    try {
      if (db && user) {
        await addDoc(collection(db, "users", user.uid, "predictions"), {
          input, result, createdAt: serverTimestamp(),
        });
      }
    } catch { /* non-critical */ }
  };

  const handleReset = () => {
    setResult(null);
    setSymptoms([]);
    setActiveStep(0);
    setAnalysisProgress(0);
  };

  const steps = [
    { label: "Patient Info", icon: User },
    { label: "Vitals & Labs", icon: Activity },
    { label: "Lifestyle", icon: Dumbbell },
    { label: "Symptoms", icon: Stethoscope },
  ];

  const selectClass = "flex h-11 md:h-10 w-full items-center rounded-xl border border-input bg-background/50 px-3 py-2 text-base md:text-sm appearance-none cursor-pointer transition-all duration-200 hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 bg-[url('data:image/svg+xml;charset=UTF-8,%3csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9";

  const canPredict = symptoms.length > 0;

  // Input field animation variants
  const fieldVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.35, ease: [0.25, 0.1, 0.25, 1] } }),
  };

  // ─── RESULTS VIEW ───
  if (result) {
    const riskColorMap = { Low: "emerald", Medium: "amber", High: "red", Critical: "red" };
    const rc = riskColorMap[result.riskLevel] || "emerald";
    return (
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/15 flex items-center justify-center"><Brain className="h-5 w-5 text-primary" /></div>
              AI Prediction Results
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">Analysis based on {symptoms.length} symptoms and {Object.keys(vitals).length} clinical parameters.</p>
          </div>
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <Button onClick={handleReset} variant="outline" className="rounded-xl h-11 flex-1 sm:flex-initial"><RotateCcw className="mr-2 h-4 w-4" /> New Prediction</Button>
            <Link href="/dashboard/reports" className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-md hover:bg-primary/90 transition-all flex-1 sm:flex-initial">
              <FileText className="h-4 w-4" /> Generate Report
            </Link>
          </div>
        </div>

        {/* Primary Diagnosis */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-3xl p-1 overflow-hidden relative border-primary/20 shadow-xl shadow-primary/5">
          <div className="absolute top-0 right-0 p-6 opacity-5"><Brain className="w-40 h-40" /></div>
          <div className="relative p-5 sm:p-6 md:p-8 bg-gradient-to-br from-background/80 to-muted/10 backdrop-blur-sm rounded-[22px]">
            <div className="flex justify-between items-start gap-2 mb-3">
              <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-2"><Brain className="w-3.5 h-3.5 text-primary shrink-0" /> AI Primary Diagnosis</p>
              <div className={`px-3 py-1 rounded-full text-xs font-bold border shadow-sm shrink-0 ${
                result.riskLevel === "Critical" ? "bg-red-500/20 text-red-500 border-red-500/30" :
                result.riskLevel === "High" ? "bg-red-500/15 text-red-500 border-red-500/20" :
                result.riskLevel === "Medium" ? "bg-amber-500/15 text-amber-500 border-amber-500/20" :
                "bg-emerald-500/15 text-emerald-500 border-emerald-500/20"
              }`}>{result.riskLevel} Risk</div>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight mt-1 mb-4 break-words">{result.primaryDiagnosis}</h2>
            <div className="flex flex-wrap gap-5 sm:gap-8 items-end">
              <div><p className="text-xs text-muted-foreground font-semibold mb-1">Confidence</p><p className="text-3xl font-bold text-primary">{result.confidence}%</p></div>
              <div><p className="text-xs text-muted-foreground font-semibold mb-1">Symptoms Matched</p><p className="text-xl font-bold">{symptoms.length}</p></div>
              <div><p className="text-xs text-muted-foreground font-semibold mb-1">Parameters Analyzed</p><p className="text-xl font-bold">15+</p></div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Charts */}
          <div className="lg:col-span-7 space-y-6">
            {/* Top Predictions Bar Chart */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-3xl p-6">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> Disease Probability Ranking</h3>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.predictions} margin={{ top: 5, right: 10, bottom: 5, left: -10 }} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" opacity={0.3} />
                    <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--color-muted-foreground)' }} />
                    <YAxis dataKey="disease" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-foreground)', fontWeight: 600 }} width={95} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', borderRadius: '12px' }} formatter={(value: number) => [`${value}%`, "Probability"]} />
                    <Bar dataKey="probability" radius={[0, 6, 6, 0]} barSize={24}>
                      {result.predictions.map((entry, i) => (
                        <Cell key={i} fill={entry.probability >= 60 ? 'var(--color-destructive)' : entry.probability >= 35 ? '#f59e0b' : 'var(--color-primary)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Risk Radar */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card rounded-3xl p-6">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2"><Target className="h-4 w-4 text-violet-500" /> Risk Assessment Radar</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={result.radarData}>
                    <PolarGrid stroke="var(--color-border)" opacity={0.3} />
                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }} />
                    <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
                    <Radar name="Risk" dataKey="value" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.2} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Recommendations */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card rounded-3xl p-6 bg-gradient-to-br from-primary/5 to-transparent border-primary/15">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI Recommendations</h3>
              <div className="space-y-3">
                {result.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-3 bg-background/50 p-3.5 rounded-xl border border-border/30">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-primary font-bold text-xs">{i + 1}</div>
                    <p className="text-sm leading-relaxed">{rec}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right: Context */}
          <div className="lg:col-span-5 space-y-6">
            {/* Patient Summary */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-3xl p-6">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2"><User className="h-4 w-4 text-primary" /> Patient Summary</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-muted/30"><p className="text-[10px] text-muted-foreground uppercase font-bold">Name</p><p className="font-semibold mt-0.5">{patientInfo.name || "—"}</p></div>
                <div className="p-3 rounded-xl bg-muted/30"><p className="text-[10px] text-muted-foreground uppercase font-bold">Age / Gender</p><p className="font-semibold mt-0.5">{patientInfo.age || "—"} / {patientInfo.gender}</p></div>
                <div className="p-3 rounded-xl bg-muted/30"><p className="text-[10px] text-muted-foreground uppercase font-bold">BMI</p><p className="font-semibold mt-0.5">{bmi || "—"}</p></div>
                <div className="p-3 rounded-xl bg-muted/30"><p className="text-[10px] text-muted-foreground uppercase font-bold">BP</p><p className="font-semibold mt-0.5">{vitals.bp_systolic || "120"}/{vitals.bp_diastolic || "80"}</p></div>
                <div className="p-3 rounded-xl bg-muted/30"><p className="text-[10px] text-muted-foreground uppercase font-bold">Heart Rate</p><p className="font-semibold mt-0.5">{vitals.heartRate || "72"} bpm</p></div>
                <div className="p-3 rounded-xl bg-muted/30"><p className="text-[10px] text-muted-foreground uppercase font-bold">Temperature</p><p className="font-semibold mt-0.5">{vitals.temperature || "98.6"}°F</p></div>
              </div>
              <div className="mt-4"><p className="text-[10px] text-muted-foreground uppercase font-bold mb-2">Symptoms</p>
                <div className="flex flex-wrap gap-1.5">{symptoms.map(s => <span key={s} className="px-2 py-1 bg-primary/10 text-primary rounded-md text-[11px] font-semibold">{s}</span>)}</div>
              </div>
            </motion.div>

            {/* Risk Factors */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card rounded-3xl p-6">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-500" /> Risk Factors</h3>
              <div className="space-y-2">
                {result.riskFactors.slice(0, 6).map((rf, i) => (
                  <div key={i} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-red-500/5 border border-red-500/10 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />{rf}
                  </div>
                ))}
                {result.riskFactors.length === 0 && <p className="text-sm text-muted-foreground">No significant risk factors identified.</p>}
              </div>
            </motion.div>

            {/* Protective Factors */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card rounded-3xl p-6">
              <h3 className="text-base font-bold mb-4 flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Protective Factors</h3>
              <div className="space-y-2">
                {result.protectiveFactors.slice(0, 5).map((pf, i) => (
                  <div key={i} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />{pf}
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/10 rounded-2xl">
          <ShieldAlert className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed"><strong className="text-foreground">Disclaimer:</strong> This AI prediction is for informational purposes only and is NOT a medical diagnosis. Always consult a qualified doctor before starting any treatment.</p>
        </div>
      </div>
    );
  }

  // ─── INPUT VIEW ───
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/15 flex items-center justify-center"><Brain className="h-5 w-5 text-primary" /></div>
          Disease Prediction
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm">Fill in clinical parameters for a comprehensive ML-powered disease prediction.</p>
      </div>

      {/* Step Indicator */}
      <div className="glass-card rounded-2xl p-2 sm:p-3 mx-auto w-full sm:w-fit max-w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {steps.map((step, i) => {
            const isCompleted = i < activeStep;
            const isActive = i === activeStep;
            return (
              <div key={i} className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setActiveStep(i)}
                  className={`relative flex items-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-300 active:scale-[0.97] ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : isCompleted
                      ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/15"
                      : "bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <step.icon className={`h-4 w-4 transition-transform duration-300 ${isActive ? "scale-110" : ""}`} />
                  )}
                  {step.label}
                  {i === 3 && symptoms.length > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-all ${isActive ? "bg-white/20" : "bg-primary/15 text-primary"}`}>{symptoms.length}</span>
                  )}
                  {isActive && (
                    <motion.div layoutId="stepHighlight" className="absolute inset-0 rounded-xl bg-primary -z-10" transition={{ type: "spring", stiffness: 400, damping: 30 }} />
                  )}
                </button>
                {i < steps.length - 1 && (
                  <div className={`w-6 h-0.5 rounded-full transition-colors duration-500 ${isCompleted ? "bg-emerald-500" : "bg-border/50"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        {/* Step 0: Patient Info */}
        {activeStep === 0 && (
          <motion.div key="s0" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }} className="glass-card rounded-3xl p-4 sm:p-6 md:p-8">
            <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-base sm:text-lg font-bold mb-5 sm:mb-6 flex flex-wrap items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-primary/15 flex items-center justify-center"><User className="h-4 w-4 text-primary" /></div>
              Patient Information
              {dbUser?.fullName && (
                <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3, type: "spring" }} className="sm:ml-auto text-xs font-medium text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3" /> Auto-filled from profile
                </motion.span>
              )}
            </motion.h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {[
                { label: "Full Name", span: "sm:col-span-2 md:col-span-1", node: <Input autoComplete="name" enterKeyHint="next" value={patientInfo.name} onChange={e => setPatientInfo({ ...patientInfo, name: e.target.value })} placeholder="Enter your name" className="bg-background/50 rounded-xl h-11 transition-all duration-200 hover:border-primary/30 focus-visible:border-primary/50 focus-visible:ring-primary/20" /> },
                { label: "Age", node: <Input type="number" inputMode="numeric" enterKeyHint="next" value={patientInfo.age} onChange={e => setPatientInfo({ ...patientInfo, age: e.target.value })} placeholder="Years" className="bg-background/50 rounded-xl h-11 transition-all duration-200 hover:border-primary/30" /> },
                { label: "Gender", node: (
                  <div className="relative group">
                    <select className={selectClass} value={patientInfo.gender} onChange={(e) => setPatientInfo({ ...patientInfo, gender: e.target.value })}>
                      <option value="" disabled hidden>Select Gender</option>
                      <option value="male">♂ Male</option>
                      <option value="female">♀ Female</option>
                      <option value="other">⚧ Other</option>
                    </select>
                  </div>
                )},
                { label: "Weight (kg)", node: <Input type="number" inputMode="decimal" enterKeyHint="next" value={patientInfo.weight} onChange={e => setPatientInfo({ ...patientInfo, weight: e.target.value })} placeholder="e.g. 70" className="bg-background/50 rounded-xl h-11 transition-all duration-200 hover:border-primary/30" /> },
                { label: "Height (cm)", node: <Input type="number" inputMode="decimal" enterKeyHint="done" value={patientInfo.height} onChange={e => setPatientInfo({ ...patientInfo, height: e.target.value })} placeholder="e.g. 175" className="bg-background/50 rounded-xl h-11 transition-all duration-200 hover:border-primary/30" /> },
                ...(bmi ? [{ label: "BMI (Calculated)", node: (
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`h-11 flex items-center gap-2 px-4 rounded-xl border bg-muted/20 text-sm font-bold ${
                    bmi < 18.5 ? "text-blue-400 border-blue-400/20" : bmi < 25 ? "text-emerald-500 border-emerald-500/20" : bmi < 30 ? "text-amber-500 border-amber-500/20" : "text-red-500 border-red-500/20"
                  }`}>
                    <span className="text-lg">{bmi}</span>
                    <span className="text-xs opacity-70">({bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese"})</span>
                  </motion.div>
                )}] : []),
              ].map((field, i) => (
                <motion.div key={field.label} custom={i} initial="hidden" animate="visible" variants={fieldVariants} className={`space-y-2 ${field.span || ""}`}>
                  <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{field.label}</Label>
                  {field.node}
                </motion.div>
              ))}
            </div>

            {/* Chronic Conditions */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8">
              <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-3 block">Pre-existing Conditions</Label>
              <div className="flex flex-wrap gap-2">
                {CHRONIC_CONDITIONS.map((c, i) => {
                  const selected = chronicConditions.includes(c);
                  return (
                    <motion.button
                      key={c}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.35 + i * 0.03 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleToggleCondition(c)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors duration-200 ${
                        selected
                          ? "bg-primary/15 text-primary border border-primary/40 shadow-sm shadow-primary/10"
                          : "bg-muted/30 text-muted-foreground border border-border/30 hover:bg-muted/50 hover:text-foreground"
                      }`}
                    >
                      {selected && <span className="mr-1">✓</span>}{c}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>

            {/* Family History */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-6">
              <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-3 block">Family History</Label>
              <div className="flex flex-wrap gap-2">
                {FAMILY_HISTORY_OPTIONS.map((f, i) => {
                  const selected = familyHistory.includes(f);
                  return (
                    <motion.button
                      key={f}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.45 + i * 0.03 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleToggleFamily(f)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors duration-200 ${
                        selected
                          ? "bg-violet-500/15 text-violet-500 border border-violet-500/40 shadow-sm shadow-violet-500/10"
                          : "bg-muted/30 text-muted-foreground border border-border/30 hover:bg-muted/50 hover:text-foreground"
                      }`}
                    >
                      {selected && <span className="mr-1">✓</span>}{f}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Step 1: Vitals */}
        {activeStep === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }} className="glass-card rounded-3xl p-4 sm:p-6 md:p-8">
            <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-base sm:text-lg font-bold mb-2 flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-red-400/15 flex items-center justify-center"><Activity className="h-4 w-4 text-red-400" /></div>
              Vitals & Lab Values
            </motion.h2>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="text-xs text-muted-foreground mb-5 sm:mb-6">These values significantly improve ML prediction accuracy. Leave blank for defaults.</motion.p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {[
                { label: "BP Systolic (mmHg)", placeholder: "120", value: vitals.bp_systolic, key: "bp_systolic", icon: "🫀" },
                { label: "BP Diastolic (mmHg)", placeholder: "80", value: vitals.bp_diastolic, key: "bp_diastolic", icon: "🫀" },
                { label: "Heart Rate (bpm)", placeholder: "72", value: vitals.heartRate, key: "heartRate", icon: "💓" },
                { label: "Temperature (°F)", placeholder: "98.6", value: vitals.temperature, key: "temperature", icon: "🌡️", step: "0.1" },
                { label: "Blood Sugar (mg/dL)", placeholder: "100", value: vitals.bloodSugar, key: "bloodSugar", icon: "🩸" },
              ].map((field, i) => (
                <motion.div key={field.key} custom={i} initial="hidden" animate="visible" variants={fieldVariants} className="space-y-2">
                  <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="text-sm">{field.icon}</span> {field.label}
                  </Label>
                  <Input
                    type="number"
                    inputMode={field.step ? "decimal" : "numeric"}
                    step={field.step || "1"}
                    placeholder={field.placeholder}
                    value={field.value}
                    onChange={e => setVitals({ ...vitals, [field.key]: e.target.value })}
                    className="bg-background/50 rounded-xl h-11 transition-all duration-200 hover:border-primary/30"
                  />
                </motion.div>
              ))}
              <motion.div custom={5} initial="hidden" animate="visible" variants={fieldVariants} className="space-y-2">
                <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <span className="text-sm">📊</span> Cholesterol
                </Label>
                <select className={selectClass} value={vitals.cholesterol} onChange={e => setVitals({ ...vitals, cholesterol: e.target.value })}>
                  <option value="normal">✅ Normal (&lt;200 mg/dL)</option>
                  <option value="borderline">⚠️ Borderline (200–239)</option>
                  <option value="high">🔴 High (240+)</option>
                </select>
              </motion.div>
            </div>
          </motion.div>
        )}

        {/* Step 2: Lifestyle */}
        {activeStep === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }} className="glass-card rounded-3xl p-4 sm:p-6 md:p-8">
            <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-base sm:text-lg font-bold mb-5 sm:mb-6 flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-emerald-500/15 flex items-center justify-center"><Dumbbell className="h-4 w-4 text-emerald-500" /></div>
              Lifestyle Factors
            </motion.h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {[
                { label: "Exercise", icon: "🏃", node: (
                  <select className={selectClass} value={lifestyle.exercise} onChange={e => setLifestyle({ ...lifestyle, exercise: e.target.value })}>
                    <option value="none">🚫 None</option>
                    <option value="light">🚶 Light (1–2x/week)</option>
                    <option value="moderate">🏃 Moderate (3–4x/week)</option>
                    <option value="regular">💪 Regular (5+/week)</option>
                  </select>
                )},
                { label: "Sleep (hours/night)", icon: "😴", node: <Input type="number" inputMode="decimal" enterKeyHint="done" value={lifestyle.sleep} onChange={e => setLifestyle({ ...lifestyle, sleep: e.target.value })} placeholder="e.g. 7" className="bg-background/50 rounded-xl h-11 transition-all duration-200 hover:border-primary/30" /> },
                { label: "Stress Level", icon: "🧠", node: (
                  <select className={selectClass} value={lifestyle.stress} onChange={e => setLifestyle({ ...lifestyle, stress: e.target.value })}>
                    <option value="low">😌 Low</option>
                    <option value="moderate">😐 Moderate</option>
                    <option value="high">😰 High</option>
                  </select>
                )},
                { label: "Symptom Duration", icon: "⏱️", node: (
                  <select className={selectClass} value={duration} onChange={e => setDuration(e.target.value)}>
                    <option value="today">Today only</option>
                    <option value="2-3days">2–3 days</option>
                    <option value="1week">~1 week</option>
                    <option value="2weeks">2+ weeks</option>
                    <option value="1month">Over a month</option>
                  </select>
                )},
                { label: "Severity", icon: "📈", node: (
                  <select className={selectClass} value={severity} onChange={e => setSeverity(e.target.value)}>
                    <option value="mild">🟢 Mild — Minor discomfort</option>
                    <option value="moderate">🟡 Moderate — Noticeable impact</option>
                    <option value="severe">🔴 Severe — Significant distress</option>
                  </select>
                )},
              ].map((field, i) => (
                <motion.div key={field.label} custom={i} initial="hidden" animate="visible" variants={fieldVariants} className="space-y-2">
                  <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span className="text-sm">{field.icon}</span> {field.label}
                  </Label>
                  {field.node}
                </motion.div>
              ))}
            </div>

            {/* Habit Toggles */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mt-7">
              <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-3 block">Habits</Label>
              <div className="flex flex-wrap gap-3">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setLifestyle({ ...lifestyle, smoking: !lifestyle.smoking })}
                  className={`flex items-center gap-3 px-5 py-3.5 rounded-xl border text-sm font-semibold transition-all duration-300 ${
                    lifestyle.smoking
                      ? "bg-red-500/10 border-red-500/30 text-red-500 shadow-sm shadow-red-500/10"
                      : "bg-muted/20 border-border/40 text-muted-foreground hover:bg-muted/40"
                  }`}
                >
                  <Cigarette className={`h-4 w-4 transition-transform duration-300 ${lifestyle.smoking ? "rotate-12" : ""}`} />
                  <span>Smoking</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${lifestyle.smoking ? "bg-red-500/20" : "bg-muted/40"}`}>
                    {lifestyle.smoking ? "YES" : "NO"}
                  </span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setLifestyle({ ...lifestyle, alcohol: !lifestyle.alcohol })}
                  className={`flex items-center gap-3 px-5 py-3.5 rounded-xl border text-sm font-semibold transition-all duration-300 ${
                    lifestyle.alcohol
                      ? "bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-sm shadow-amber-500/10"
                      : "bg-muted/20 border-border/40 text-muted-foreground hover:bg-muted/40"
                  }`}
                >
                  <Wine className={`h-4 w-4 transition-transform duration-300 ${lifestyle.alcohol ? "rotate-12" : ""}`} />
                  <span>Alcohol</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${lifestyle.alcohol ? "bg-amber-500/20" : "bg-muted/40"}`}>
                    {lifestyle.alcohol ? "YES" : "NO"}
                  </span>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Step 3: Symptoms */}
        {activeStep === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }} className="glass-card rounded-3xl p-4 sm:p-6 md:p-8">
            <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-base sm:text-lg font-bold mb-5 sm:mb-6 flex flex-wrap items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-violet-500/15 flex items-center justify-center"><Stethoscope className="h-4 w-4 text-violet-500" /></div>
              Select Your Symptoms
              <span className="ml-auto text-xs font-medium text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-full">
                {symptoms.length} of {SYMPTOMS_LIST.length} selected
              </span>
            </motion.h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
              {SYMPTOMS_LIST.map((sym, i) => {
                const isSelected = symptoms.includes(sym);
                return (
                  <motion.button
                    key={sym}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.05 + i * 0.015, duration: 0.25 }}
                    whileHover={{ scale: 1.04, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleToggleSymptom(sym)}
                    className={`text-left border p-3 rounded-xl flex items-center gap-2.5 transition-colors duration-200 text-sm ${
                      isSelected
                        ? "bg-primary/10 border-primary/50 text-primary font-semibold shadow-sm shadow-primary/10"
                        : "bg-background/30 border-border/40 hover:border-border/80 hover:bg-muted/30"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${
                      isSelected ? "bg-primary border-primary text-primary-foreground scale-110" : "border-input/70 bg-transparent"
                    }`}>
                      {isSelected && <CheckCircle2 className="h-3 w-3" />}
                    </div>
                    {sym}
                  </motion.button>
                );
              })}
            </div>
            <AnimatePresence>
              {symptoms.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-5 p-4 rounded-2xl bg-primary/5 border border-primary/10 overflow-hidden"
                >
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2.5">Selected Symptoms ({symptoms.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {symptoms.map((s, i) => (
                      <motion.span
                        key={s}
                        initial={{ opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.7 }}
                        transition={{ delay: i * 0.02 }}
                        whileHover={{ scale: 1.08 }}
                        onClick={() => handleToggleSymptom(s)}
                        className="px-3 py-1.5 bg-primary/15 text-primary rounded-lg text-xs font-semibold cursor-pointer hover:bg-red-500/15 hover:text-red-500 transition-colors duration-200 flex items-center gap-1"
                      >
                        {s} <span className="opacity-50 group-hover:opacity-100">✕</span>
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation & Predict */}
      <motion.div layout className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex gap-3 w-full sm:w-auto">
          <Button
            onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
            variant="outline"
            disabled={activeStep === 0}
            className="rounded-xl h-11 px-5 flex-1 sm:flex-initial transition-all duration-200 active:scale-95 disabled:opacity-40"
          >
            ← Back
          </Button>
          {activeStep < 3 && (
            <Button
              onClick={() => setActiveStep(activeStep + 1)}
              className="rounded-xl h-11 px-5 flex-1 sm:flex-initial shadow-md shadow-primary/15 transition-all duration-200 active:scale-95"
            >
              Next Step →
            </Button>
          )}
        </div>
        {activeStep === 3 && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300 }} className="w-full sm:w-auto">
            <Button
              onClick={handlePredict}
              disabled={!canPredict || isAnalyzing}
              className="w-full sm:w-auto h-12 px-8 rounded-xl font-semibold shadow-lg shadow-primary/25 transition-all duration-200 active:scale-95 disabled:opacity-40"
            >
              {isAnalyzing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Running Prediction...</> : <><Brain className="mr-2 h-5 w-5" /> Run ML Prediction</>}
            </Button>
          </motion.div>
        )}
      </motion.div>

      {/* Analyzing Overlay */}
      <AnimatePresence>
        {isAnalyzing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="glass-card rounded-3xl p-6 sm:p-10 max-w-sm w-full text-center">
              <div className="relative w-24 h-24 mx-auto mb-6">
                <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
                <div className="relative w-full h-full bg-background rounded-full flex items-center justify-center border-2 border-primary/30">
                  <Brain className="w-10 h-10 text-primary animate-pulse" />
                </div>
                <div className="absolute inset-[-6px] border-4 border-transparent border-t-primary rounded-full animate-spin" />
              </div>
              <h3 className="text-lg font-bold mb-2">Running ML Models</h3>
              <p className="text-sm text-muted-foreground mb-4">Analyzing {symptoms.length} symptoms × 15+ parameters</p>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <motion.div className="h-full bg-primary rounded-full" style={{ width: `${analysisProgress}%` }} />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{analysisProgress}%</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Disclaimer */}
      <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/10 rounded-2xl">
        <ShieldAlert className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground leading-relaxed"><strong className="text-foreground">Disclaimer:</strong> This tool uses pattern-matching algorithms and is NOT a certified medical diagnostic tool. Results are approximate and for informational purposes only.</p>
      </div>
    </div>
  );
}
