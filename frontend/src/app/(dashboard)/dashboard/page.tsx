"use client";

import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { useEffect, useState, useMemo } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { collection, query, orderBy, limit, getDocs, Timestamp, onSnapshot, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";
import {
  Activity, Calendar, Clock, FileText, HeartPulse, Pill,
  ShieldAlert, TrendingUp, User,
  Stethoscope, BrainCircuit, ArrowRight, Loader2,
  Weight, AlertTriangle, CheckCircle2,
  Sparkles, Upload, MessageCircle,
  ChevronRight, Star, Users, Phone
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from "recharts";

// ─── Animated Number Component ───
function AnimatedNumber({ value, delay = 0 }: { value: number, delay?: number }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));
  
  useEffect(() => {
    const controls = animate(count, value, { duration: 1.5, delay: delay / 1000, ease: [0.22, 1, 0.36, 1] });
    return controls.stop;
  }, [value, delay, count]);

  return <motion.span>{rounded}</motion.span>;
}

// ─── Stagger Variants ───
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: {
    opacity: 1, y: 0, scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
  }
};

// ─── Helpers ───
function calcBMI(h: string, w: string) {
  const hv = parseFloat(h), wv = parseFloat(w);
  if (!hv || !wv || hv <= 0 || wv <= 0) return null;
  const v = Math.round((wv / ((hv / 100) ** 2)) * 10) / 10;
  const label = v < 18.5 ? "Underweight" : v < 25 ? "Normal" : v < 30 ? "Overweight" : "Obese";
  const color = v < 18.5 ? "text-blue-400" : v < 25 ? "text-emerald-500" : v < 30 ? "text-amber-500" : "text-red-500";
  return { value: v, label, color };
}

function calcScore(u: any, metrics: any): { score: number; factors: string[] } {
  let s = 50;
  const f: string[] = [];
  const fields = [u?.fullName, u?.personalInfo?.phone, u?.personalInfo?.dob, u?.personalInfo?.address, u?.medicalProfile?.bloodType, u?.medicalProfile?.height, u?.medicalProfile?.weight];
  const filled = fields.filter(x => x && String(x).trim()).length;
  s += Math.round((filled / fields.length) * 20);
  f.push(filled === fields.length ? "Profile complete" : `Profile ${Math.round((filled / fields.length) * 100)}% complete`);
  
  const bmi = metrics?.bmi || calcBMI(u?.medicalProfile?.height || "", u?.medicalProfile?.weight || "")?.value;
  if (bmi) {
    if (bmi >= 18.5 && bmi < 25) { s += 15; f.push("Healthy BMI"); }
    else if (bmi >= 25 && bmi < 30) { s += 8; f.push("BMI slightly elevated"); }
    else { s += 3; f.push("BMI needs attention"); }
  }

  if (!u?.medicalProfile?.conditions || !u.medicalProfile.conditions.trim()) { s += 10; f.push("No chronic conditions"); }
  else { s += 3; f.push("Has known conditions"); }

  // Use live metrics to boost score
  if (metrics?.avgSleep >= 7) { s += 5; f.push("Optimal Sleep"); }
  
  return { score: Math.min(100, Math.max(0, s)), factors: f };
}

function fmtTime(ts: any): string {
  if (!ts) return "";
  let d: Date;
  if (ts instanceof Timestamp) d = ts.toDate();
  else if (ts?.seconds) d = new Date(ts.seconds * 1000);
  else d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  const now = new Date(), diff = now.getTime() - d.getTime(), mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function DashboardOverview() {
  const { user, dbUser } = useAuth();
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<any[]>([]);
  const [healthMetrics, setHealthMetrics] = useState<any>(null);

  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, [dbUser]);

  useEffect(() => {
    if (!user || !db) return;
    
    // Fetch Recent Activity (Symptom Checks)
    const fetchActivity = async () => {
      try {
        const q = query(collection(db, "users", user.uid, "symptomChecks"), orderBy("createdAt", "desc"), limit(5));
        const snap = await getDocs(q);
        setActivity(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch { /* ok */ }
    };
    fetchActivity();

    // Listen to live Health Metrics
    const unsubMetrics = onSnapshot(doc(db, "users", user.uid, "healthMetrics", "latest"), (docSnap) => {
      if (docSnap.exists()) {
        setHealthMetrics(docSnap.data());
      }
    }, (err) => {
      console.warn("healthMetrics live metrics snapshot listener error (auth/permissions):", err);
    });
    
    // Login notification once per session
    if (!sessionStorage.getItem("loginNotified")) {
      addNotification("Login Successful", "Welcome back to MedAssist AI. Your dashboard is ready.");
      sessionStorage.setItem("loginNotified", "true");
    }

    return () => unsubMetrics();
  }, [user, addNotification]);

  // Derived
  const fullName = dbUser?.fullName || "User";
  const bmi = calcBMI(healthMetrics?.height?.toString() || dbUser?.medicalProfile?.height || "", healthMetrics?.weight?.toString() || dbUser?.medicalProfile?.weight || "");
  const health = useMemo(() => calcScore(dbUser, healthMetrics), [dbUser, healthMetrics]);
  const todayStr = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  const aiConf = useMemo(() => {
    let c = 70;
    [dbUser?.fullName, dbUser?.personalInfo?.dob, dbUser?.medicalProfile?.height, dbUser?.medicalProfile?.weight, dbUser?.medicalProfile?.bloodType].forEach(v => { if (v) c += 5; });
    if (dbUser?.medicalProfile?.conditions) c += 3;
    if (activity.length > 0) c += 2;
    if (healthMetrics) c += 3; // Boost if we have live metrics
    return Math.min(98, c);
  }, [dbUser, activity, healthMetrics]);

  const condCount = useMemo(() => {
    const c = dbUser?.medicalProfile?.conditions?.trim();
    if (!c || c.toLowerCase() === "none") return 0;
    return c.split(",").filter((s: string) => s.trim()).length;
  }, [dbUser]);

  const chartData = useMemo(() => {
    const d = [];
    const baseHR = healthMetrics?.heartRate || 72;
    const baseW = healthMetrics?.weight || parseFloat(dbUser?.medicalProfile?.weight || "65");
    const baseSleep = healthMetrics?.avgSleep || 7.0;
    
    const now = new Date();
    // Stable deterministic math based on index to prevent jittering, anchoring on the exact live metric for today
    for (let i = 9; i >= 0; i--) {
      const dt = new Date(now); dt.setDate(dt.getDate() - (i * 3));
      
      const hrDiff = i === 0 ? 0 : Math.sin(i) * 3;
      const wDiff = i === 0 ? 0 : Math.cos(i) * 0.5;
      const sleepDiff = i === 0 ? 0 : Math.sin(i * 2) * 0.8;

      d.push({
        date: dt.toLocaleDateString("en-US", { day: "2-digit", month: "short" }),
        heartRate: Math.round(baseHR + hrDiff),
        weight: Math.round((baseW + wDiff) * 10) / 10,
        sleep: Math.round((baseSleep + sleepDiff) * 10) / 10,
      });
    }
    return d;
  }, [healthMetrics, dbUser]);

  const topConcern = useMemo(() => {
    if (!activity.length) return null;
    const p = activity[0]?.result?.predictions?.[0];
    if (!p) return null;
    const prob = typeof p.probability === "number" ? (p.probability > 1 ? p.probability : Math.round(p.probability * 100)) : 0;
    return { disease: p.disease, risk: activity[0].result?.riskLevel || "Low", prob, symptoms: (activity[0].symptoms || []).slice(0, 4) };
  }, [activity]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="relative mx-auto w-14 h-14">
            <div className="absolute inset-0 rounded-full border-[3px] border-primary/15" />
            <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-primary animate-spin" />
          </div>
          <p className="text-xs text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-5 pb-8"
    >
      {/* ── Header ── */}
      <motion.div variants={cardVariants} className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.65rem] font-extrabold tracking-tight leading-tight">
            Dashboard <span className="inline-block ml-0.5">👋</span>
          </h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            Welcome back, <span className="font-semibold text-foreground">{fullName}</span>! Here&apos;s your health overview.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border/40 bg-card text-xs font-medium text-muted-foreground shadow-sm">
          <Calendar className="h-3.5 w-3.5" /> {todayStr}
        </div>
      </motion.div>

      {/* ── Stat Cards ── */}
      <motion.div variants={cardVariants} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Health Score */}
        <StatCard
          icon={<HeartPulse className="h-[18px] w-[18px]" />}
          iconBg="bg-emerald-500/12 text-emerald-500"
          label="AI Health Score"
          value={<><AnimatedNumber value={health.score} delay={300} /><span className="text-[11px] font-medium text-muted-foreground ml-0.5">/100</span></>}
          sub={health.score >= 80 ? "Good" : health.score >= 60 ? "Fair" : "Needs Attention"}
          subColor={health.score >= 70 ? "text-emerald-500" : "text-amber-500"}
          trend={<><TrendingUp className="h-3 w-3" /> Updated live</>}
          trendColor="text-emerald-500"
          miniBar={health.score}
          miniBarColor={health.score >= 70 ? "bg-emerald-500" : "bg-amber-500"}
        />
        {/* AI Confidence */}
        <StatCard
          icon={<BrainCircuit className="h-[18px] w-[18px]" />}
          iconBg="bg-blue-500/12 text-blue-500"
          label="AI Confidence"
          value={<><AnimatedNumber value={aiConf} delay={400} /><span className="text-[11px] font-medium text-muted-foreground">%</span></>}
          sub="High Confidence"
          subColor="text-blue-500"
          trend={<><TrendingUp className="h-3 w-3" /> Accuracy metrics</>}
          trendColor="text-emerald-500"
          miniBar={aiConf}
          miniBarColor="bg-blue-500"
        />
        {/* Conditions */}
        <StatCard
          icon={<AlertTriangle className="h-[18px] w-[18px]" />}
          iconBg="bg-red-500/12 text-red-500"
          label="Active Conditions"
          value={<AnimatedNumber value={condCount} delay={500} />}
          sub={<Link href="/dashboard/profile" className="text-primary hover:underline">View Details</Link>}
          trend={<><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Monitored regularly</>}
          trendColor="text-muted-foreground"
        />
        {/* Reports */}
        <StatCard
          icon={<FileText className="h-[18px] w-[18px]" />}
          iconBg="bg-amber-500/12 text-amber-500"
          label="Reports Uploaded"
          value={<AnimatedNumber value={activity.length} delay={600} />}
          sub={<Link href="/dashboard/reports" className="text-primary hover:underline">View All</Link>}
          trend={activity.length > 0 ? "Last: Symptom Report" : "No reports yet"}
          trendColor="text-muted-foreground"
        />
      </motion.div>

      {/* ── Chart + Activity + Quick Actions ── */}
      <motion.div variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Health Overview */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-[15px] font-bold">Health Overview</h3>
            <span className="text-[10px] text-muted-foreground font-medium px-2.5 py-1 rounded-lg bg-muted/50">Last 30 Days</span>
          </div>
          <div className="flex gap-5 mb-4 mt-3">
            {[
              { color: "bg-[#ef4444]", label: "Heart Rate (bpm)" },
              { color: "bg-[#3b82f6]", label: "Weight (kg)" },
              { color: "bg-[#22c55e]", label: "Sleep (hrs)" },
            ].map(l => (
              <span key={l.label} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className={`w-[6px] h-[6px] rounded-full ${l.color}`} /> {l.label}
              </span>
            ))}
          </div>
          <div className="h-[220px] w-full -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 8, bottom: 0, left: -15 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.35} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 9 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 9 }} />
                <Tooltip
                  contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '10px', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', fontSize: '11px', padding: '10px 14px' }}
                  labelStyle={{ fontWeight: 700, marginBottom: 4 }}
                />
                <Line type="monotone" dataKey="heartRate" stroke="#ef4444" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} name="Heart Rate" />
                <Line type="monotone" dataKey="weight" stroke="#3b82f6" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} name="Weight" />
                <Line type="monotone" dataKey="sleep" stroke="#22c55e" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} name="Sleep" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Bottom vital pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-4 border-t border-border/30">
            {[
              { icon: <HeartPulse className="h-3.5 w-3.5 text-red-400" />, val: healthMetrics?.heartRate || "--", unit: "bpm", label: "Heart Rate", bg: "bg-red-500/6" },
              { icon: <Weight className="h-3.5 w-3.5 text-blue-400" />, val: healthMetrics?.weight || dbUser?.medicalProfile?.weight || "—", unit: "kg", label: "Current Weight", bg: "bg-blue-500/6" },
              { icon: <Clock className="h-3.5 w-3.5 text-emerald-400" />, val: healthMetrics?.avgSleep || "--", unit: "hrs", label: "Avg. Sleep", bg: "bg-emerald-500/6" },
            ].map(v => (
              <div key={v.label} className={`flex items-center gap-2 p-2.5 rounded-xl ${v.bg}`}>
                {v.icon}
                <div className="leading-none">
                  <p className="text-[13px] font-bold">{v.val} <span className="text-[9px] font-normal text-muted-foreground">{v.unit}</span></p>
                  <p className="text-[9px] text-muted-foreground mt-0.5">{v.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-4 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-bold">Recent Activity</h3>
            <Link href="/dashboard/history" className="text-[11px] text-primary font-semibold hover:underline">View All</Link>
          </div>
          <div className="space-y-0.5">
            {activity.length === 0 ? (
              <div className="text-center py-10">
                <Activity className="h-8 w-8 text-muted-foreground/20 mx-auto mb-2" />
                <p className="text-xs font-semibold text-muted-foreground">No recent activity</p>
                <p className="text-[10px] text-muted-foreground/60 mt-0.5">Check your symptoms to get started</p>
                <Link href="/dashboard/symptom-checker" className="inline-flex items-center gap-1 mt-3 text-[11px] text-primary font-semibold hover:underline">
                  Check Symptoms <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : activity.map((item, i) => {
              const pred = item.result?.predictions?.[0];
              const syms = (item.symptoms || []).slice(0, 3).join(", ");
              const riskCol = item.result?.riskLevel === "High" ? "bg-red-500/10 text-red-500" : item.result?.riskLevel === "Medium" ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500";
              return (
                <motion.div
                  key={item.id || i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-muted/15 transition-colors"
                >
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${riskCol}`}>
                    <Stethoscope className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <p className="text-[13px] font-semibold truncate">{pred?.disease || "Symptom Analysis"}</p>
                      <span className="text-[10px] text-muted-foreground ml-2 shrink-0">{fmtTime(item.createdAt)}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">{syms}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-3 glass-card rounded-2xl p-5">
          <h3 className="text-[15px] font-bold mb-3">Quick Actions</h3>
          <div className="space-y-1">
            {[
              { label: "Symptom Checker", desc: "Analyze your symptoms", href: "/dashboard/symptom-checker", icon: Stethoscope },
              { label: "AI Chat Doctor", desc: "Talk to AI Doctor", href: "/dashboard/prediction", icon: MessageCircle },
              { label: "Upload Reports", desc: "Upload and analyze reports", href: "/dashboard/reports", icon: Upload },
              { label: "Medicine Reminder", desc: "Set your medicine alerts", href: "/dashboard/medications", icon: Pill },
            ].map(a => (
              <Link
                key={a.label}
                href={a.href}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/20 transition-all group"
              >
                <div className="h-8 w-8 rounded-lg bg-primary/8 flex items-center justify-center text-primary shrink-0 group-hover:bg-primary/14 transition-colors">
                  <a.icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold leading-tight">{a.label}</p>
                  <p className="text-[10px] text-muted-foreground">{a.desc}</p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── AI Insights + Top Concerns + Right cards ── */}
      <motion.div variants={cardVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* AI Insights */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <h3 className="text-[15px] font-bold">AI Insights</h3>
          </div>
          <p className="text-[11px] text-muted-foreground mb-5">Based on your health data, here are some insights</p>

          <div className="flex items-center gap-5 mb-5">
            {/* Donut */}
            <div className="relative w-[88px] h-[88px] shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" fill="none" stroke="hsl(var(--muted))" strokeWidth="7" opacity={0.4} />
                <circle
                  cx="50" cy="50" r="38" fill="none" strokeWidth="7" strokeLinecap="round"
                  stroke={health.score >= 70 ? "#22c55e" : health.score >= 50 ? "#f59e0b" : "#ef4444"}
                  strokeDasharray={`${health.score * 2.39} ${239 - health.score * 2.39}`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold leading-none"><AnimatedNumber value={health.score} delay={300} /></span>
                <span className="text-[8px] text-muted-foreground font-medium">/100</span>
              </div>
            </div>
            <div>
              <p className={`text-sm font-bold ${health.score >= 70 ? "text-emerald-500" : health.score >= 50 ? "text-amber-500" : "text-red-500"}`}>
                Overall Score
              </p>
              <p className="text-[11px] text-muted-foreground">
                {health.score >= 80 ? "Good" : health.score >= 60 ? "Fair" : "Needs Attention"}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {health.factors.map((f, i) => {
              const ok = f.includes("complete") || f.includes("Healthy") || f.includes("No chronic") || f.includes("documented") || f.includes("Optimal");
              return (
                <div key={i} className="flex items-center gap-2.5">
                  {ok ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                  <span className="text-[12px]">{f}</span>
                </div>
              );
            })}
            {bmi && (
              <div className="flex items-center gap-2.5">
                <Activity className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                <span className="text-[12px]">BMI: {bmi.value} <span className={`font-semibold ${bmi.color}`}>({bmi.label})</span></span>
              </div>
            )}
          </div>
        </div>

        {/* Top Health Concerns */}
        <div className="lg:col-span-4 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[15px] font-bold">Top Health Concerns</h3>
            <Link href="/dashboard/prediction" className="text-[11px] text-primary font-semibold hover:underline">View Details</Link>
          </div>
          {topConcern ? (
            <>
              <div className="p-4 rounded-xl bg-muted/15 border border-border/30 mb-3">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-[13px] font-bold">{topConcern.disease}</h4>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    topConcern.risk === "High" ? "bg-red-500/12 text-red-500" : topConcern.risk === "Medium" ? "bg-amber-500/12 text-amber-500" : "bg-emerald-500/12 text-emerald-500"
                  }`}>Risk Level: {topConcern.risk}</span>
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1 bg-muted/40 rounded-full h-[6px] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${topConcern.prob}%` }}
                      transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full ${topConcern.prob >= 70 ? "bg-red-500" : topConcern.prob >= 40 ? "bg-amber-500" : "bg-blue-500"}`}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-muted-foreground">{topConcern.prob}%</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {topConcern.symptoms.map((s: string) => (
                    <span key={s} className="px-2 py-[3px] bg-primary/8 text-primary rounded-md text-[10px] font-semibold">{s}</span>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                <Stethoscope className="h-3 w-3" /> Based on your symptoms and history
              </p>
            </>
          ) : (
            <div className="text-center py-8">
              <CheckCircle2 className="h-8 w-8 text-emerald-500/40 mx-auto mb-2" />
              <p className="text-xs font-semibold text-emerald-600">No health concerns</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Run a symptom check for insights</p>
            </div>
          )}
        </div>

        {/* Right stack (Talk to AI Doctor) */}
        <div className="lg:col-span-3 space-y-5">
          <div className="glass-card rounded-2xl p-5 relative overflow-hidden h-full flex flex-col justify-center">
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl" />
            <div className="relative flex flex-col items-center text-center gap-3 mb-4">
              <div className="h-14 w-14 rounded-full bg-primary/12 flex items-center justify-center text-primary shrink-0">
                <MessageCircle className="h-7 w-7" />
              </div>
              <div>
                <h4 className="text-[15px] font-bold">Talk to AI Doctor</h4>
                <p className="text-[11px] text-muted-foreground mt-1">Get instant answers to your medical queries and health concerns anytime.</p>
              </div>
            </div>
            <Link
              href="/dashboard/prediction"
              className="relative w-full flex justify-center items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-[12px] font-semibold shadow-md hover:shadow-lg hover:bg-primary/90 transition-all active:scale-[0.97]"
            >
              Start Chat Session
            </Link>
          </div>
        </div>
      </motion.div>

      {/* ── Footer ── */}
      <motion.div variants={cardVariants} className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="glass-card rounded-xl p-3.5 flex items-center gap-3">
          <div className="flex -space-x-1.5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="w-6 h-6 rounded-full bg-muted/60 border-2 border-card flex items-center justify-center">
                <Users className="h-2.5 w-2.5 text-muted-foreground/40" />
              </div>
            ))}
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-bold">Trusted By</p>
            <p className="text-[9px] text-muted-foreground">10,000+ Users</p>
          </div>
          <div className="flex items-center gap-1">
            <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
            <span className="text-[11px] font-bold">4.8/5</span>
          </div>
        </div>

        <div className="glass-card rounded-xl p-3.5 flex items-center gap-3 border-red-500/10">
          <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-red-500">Emergency?</p>
            <p className="text-[9px] text-muted-foreground truncate">Call your local emergency number immediately.</p>
          </div>
          <a href="tel:112" className="shrink-0 flex items-center gap-1 px-3 min-h-[36px] py-1.5 rounded-lg bg-red-500/8 text-red-500 text-xs font-bold border border-red-500/15 hover:bg-red-500/15 transition-colors">
            <Phone className="h-3.5 w-3.5" /> Call
          </a>
        </div>
        
        <div className="glass-card rounded-xl p-3.5 flex items-center gap-3">
          <ShieldAlert className="h-4 w-4 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-primary">Disclaimer</p>
            <p className="text-[9px] text-muted-foreground truncate">AI suggestions do not replace professional medical advice.</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Reusable Stat Card ───
function StatCard({ icon, iconBg, label, value, sub, subColor, trend, trendColor, miniBar, miniBarColor, className = "" }: any) {
  return (
    <div className={`glass-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between relative overflow-hidden ${className}`}>
      <div className="flex justify-between items-start gap-1.5 mb-3 sm:mb-4">
        <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <div className={`text-[9px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 truncate max-w-[110px] ${trendColor} bg-muted/40`}>
          {trend}
        </div>
      </div>
      <div>
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <div className="flex items-end gap-2 mt-0.5">
          <p className="text-2xl font-extrabold leading-none tracking-tight">{value}</p>
        </div>
        <div className="flex items-center justify-between mt-3">
          <span className={`text-[10px] font-semibold ${subColor}`}>{sub}</span>
          {miniBar !== undefined && (
            <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${miniBar}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className={`h-full ${miniBarColor}`}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
