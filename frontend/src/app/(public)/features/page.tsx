"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  Activity,
  HeartPulse,
  FileText,
  Zap,
  Users,
  Sparkles,
  BadgeCheck,
  ShieldCheck,
  History,
  Pill,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { collection, getCountFromServer } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

/* ───────────────────────── animation variants ───────────────────────── */

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.07, ease: "easeOut" },
  }),
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

/* ─────────────────────────── feature data ────────────────────────────── */

const features = [
  {
    icon: Brain,
    title: "AI Symptom Analysis",
    description:
      "Our deep-learning engine cross-references your symptoms to surface the most probable conditions instantly.",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    border: "border-blue-500/20",
    glow: "from-blue-500/20",
  },
  {
    icon: Activity,
    title: "Disease Prediction",
    description:
      "Get disease-prediction results with confidence scores powered by an optimised inference pipeline.",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
    glow: "from-rose-500/20",
  },
  {
    icon: FileText,
    title: "Smart Health Reports",
    description:
      "Auto-generated, actionable reports compile your AI analyses and metrics into beautiful clinical PDFs.",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    glow: "from-amber-500/20",
  },
  {
    icon: History,
    title: "Medical History Timeline",
    description:
      "A comprehensive, chronological timeline of all your past conditions, surgeries, and clinical visits.",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    glow: "from-emerald-500/20",
  },
  {
    icon: HeartPulse,
    title: "Health Metrics & Vitals",
    description:
      "Log and track your daily vitals, BMI, sleep, and steps to keep a close watch on your wellness trends.",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
    glow: "from-purple-500/20",
  },
  {
    icon: Pill,
    title: "Medication Management",
    description:
      "Manage all your active prescriptions, log dosages, and keep an active record of your treatments.",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/20",
    glow: "from-cyan-500/20",
  },
];

/* ═══════════════════════════ PAGE COMPONENT ══════════════════════════ */

export default function FeaturesPage() {
  const [liveUserCount, setLiveUserCount] = useState<number | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const coll = collection(db, "users");
        const snapshot = await getCountFromServer(coll);
        setLiveUserCount(snapshot.data().count);
      } catch (err) {
        console.warn("Failed to fetch live stats", err);
      }
    }
    fetchStats();
  }, []);

  const highlights = [
    {
      icon: Sparkles,
      title: "State-of-the-Art AI",
      description:
        "Built on powerful machine learning models, our platform delivers diagnostic insights instantly.",
      stat: "99.2%",
      statLabel: "Target Accuracy",
      gradient: "from-blue-600 to-indigo-600",
      glowColor: "shadow-blue-500/25",
    },
    {
      icon: Users,
      title: "Live Platform Growth",
      description:
        "Watch our platform grow in real-time as patients and clinicians join the intelligent healthcare revolution.",
      stat: liveUserCount !== null ? `${liveUserCount}+` : "Syncing...",
      statLabel: "Registered Users",
      gradient: "from-emerald-600 to-teal-600",
      glowColor: "shadow-emerald-500/25",
    },
    {
      icon: ShieldCheck,
      title: "Privacy First",
      description:
        "Your data is securely stored in Firebase with strict rules. You own your health history.",
      stat: "100%",
      statLabel: "Secure & Encrypted",
      gradient: "from-violet-600 to-purple-600",
      glowColor: "shadow-violet-500/25",
    },
  ];

  return (
    <>
      {/* ──────────────────── HERO BANNER ──────────────────── */}
      <section className="relative overflow-hidden bg-[#FAFBFF] dark:bg-background pt-8 pb-12 lg:pt-12 lg:pb-16">
        {/* Gradient blobs */}
        <div className="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
          <div
            className="absolute -top-[30%] left-[10%] w-[55%] h-[55%] rounded-full opacity-30 dark:opacity-15"
            style={{
              background:
                "radial-gradient(circle, #2563EB 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute top-[30%] right-[5%] w-[45%] h-[50%] rounded-full opacity-25 dark:opacity-10"
            style={{
              background:
                "radial-gradient(circle, #60A5FA 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute bottom-[-20%] left-[40%] w-[40%] h-[40%] rounded-full opacity-20 dark:opacity-10"
            style={{
              background:
                "radial-gradient(circle, #818CF8 0%, transparent 70%)",
            }}
          />
        </div>

        {/* Dot grid overlay */}
        <div
          className="absolute inset-0 -z-[5] opacity-[0.035] dark:opacity-[0.05]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #2563EB 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="container mx-auto px-4 md:px-8 max-w-5xl text-center relative z-10">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E5F0FF] dark:bg-primary/10 text-primary border border-primary/10 shadow-sm mb-8"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold tracking-wide flex items-center gap-2">
              Explore All Capabilities
              {liveUserCount !== null && (
                <span className="flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </span>
              )}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0F172A] dark:text-foreground leading-[1.1] mb-6 text-balance"
          >
            AI-Powered Features for{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2563EB] to-[#818CF8]">
              Modern Healthcare
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg lg:text-xl text-slate-500 dark:text-muted-foreground max-w-2xl mx-auto leading-relaxed font-medium mb-10"
          >
            From real-time symptom analysis to predictive health insights,
            discover the comprehensive suite of tools that make MedAssist AI the
            most trusted platform for intelligent healthcare.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/register" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="group w-full sm:w-auto h-14 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-8 text-base font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-blue-500/40 hover:brightness-110"
              >
                Get Started
                <Zap className="ml-2 h-4 w-4 transition-transform duration-300 group-hover:scale-110 group-hover:fill-current" />
              </Button>
            </Link>
            <Link href="/how-it-works" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto h-14 rounded-full border-slate-200 bg-white px-8 text-base font-medium text-slate-700 shadow-sm transition-all duration-300 hover:scale-105 hover:bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                How It Works
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ──────────────────── FEATURES GRID ──────────────────── */}
      <section className="py-12 bg-background">
        <div className="container mx-auto px-4 md:px-8 max-w-6xl">
          {/* Section heading */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            variants={scaleIn}
            className="text-center max-w-3xl mx-auto mb-14 lg:mb-20"
          >
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-5 text-balance">
              Everything You Need,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2563EB] to-[#60A5FA]">
                All in One Place
              </span>
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              Six powerful modules working together to give you a 360°
              view of your health — powered by artificial intelligence and
              backed by clinical science.
            </p>
          </motion.div>

          {/* Bento Grid */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7 auto-rows-auto md:auto-rows-[250px]"
          >
            {features.map((feature, i) => {
              // Create a bento box layout by making some cards span 2 columns or rows
              const isLarge = i === 0 || i === 3;
              return (
                <motion.div
                  key={feature.title}
                  custom={i}
                  variants={fadeUp}
                  className={`group relative rounded-[2rem] p-8 border ${feature.border} bg-card/60 dark:bg-slate-800/30 backdrop-blur-lg shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 hover:-translate-y-1.5 overflow-hidden flex flex-col justify-between ${
                    isLarge ? "md:col-span-2 lg:col-span-2" : "col-span-1"
                  }`}
                >
                  {/* Hover glow */}
                  <div
                    className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-gradient-to-br ${feature.glow} via-transparent to-transparent pointer-events-none`}
                  />

                  {/* Decorative corner dots */}
                  <div className="absolute top-4 right-4 flex gap-1.5 opacity-0 group-hover:opacity-40 transition-opacity duration-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  </div>

                  {/* Icon */}
                  <div
                    className={`h-16 w-16 rounded-2xl ${feature.bg} ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500 shadow-sm`}
                  >
                    <feature.icon className="h-8 w-8" strokeWidth={2} />
                  </div>

                  {/* Content */}
                  <div>
                    <h3 className="text-xl md:text-2xl font-bold mb-3 tracking-tight group-hover:text-primary transition-colors duration-300">
                      {feature.title}
                    </h3>
                    <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-lg">
                      {feature.description}
                    </p>
                  </div>

                  {/* Bottom shine line on hover */}
                  <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-primary/50 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-700" />
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ──────────────────── WHY CHOOSE US ──────────────────── */}
      <section className="relative py-16 bg-[#FAFBFF] dark:bg-slate-950/50 overflow-hidden">
        {/* Subtle background pattern */}
        <div
          className="absolute inset-0 -z-10 opacity-[0.03] dark:opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #2563EB 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="container mx-auto px-4 md:px-8 max-w-7xl">
          {/* Section heading */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            variants={scaleIn}
            className="text-center max-w-3xl mx-auto mb-14 lg:mb-20"
          >
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight mb-5 text-balance">
              Why Healthcare Leaders{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2563EB] to-[#818CF8]">
                Choose Us
              </span>
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              Trusted by clinicians and patients worldwide,
              MedAssist AI sets the standard for intelligent healthcare
              technology.
            </p>
          </motion.div>

          {/* Highlight Cards */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="grid md:grid-cols-3 gap-8"
          >
            {highlights.map((item, i) => (
              <motion.div
                key={item.title}
                custom={i}
                variants={fadeUp}
                className={`group relative rounded-[2.5rem] p-8 lg:p-10 bg-card/70 dark:bg-slate-800/40 backdrop-blur-xl border border-border/50 shadow-lg hover:shadow-2xl ${item.glowColor} transition-all duration-500 hover:-translate-y-2 overflow-hidden`}
              >
                {/* Top gradient bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${item.gradient} opacity-80 group-hover:opacity-100 transition-opacity`}
                />

                {/* Glow blob behind card */}
                <div
                  className={`absolute -top-20 -right-20 w-48 h-48 rounded-full bg-gradient-to-br ${item.gradient} opacity-0 group-hover:opacity-10 dark:group-hover:opacity-15 blur-3xl transition-opacity duration-700 pointer-events-none`}
                />

                {/* Icon */}
                <div
                  className={`h-16 w-16 rounded-[1.5rem] bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-7 shadow-lg ${item.glowColor} group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500`}
                >
                  <item.icon
                    className="h-7 w-7 text-white"
                    strokeWidth={2}
                  />
                </div>

                {/* Stat */}
                <div className="mb-6">
                  <p className="text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                    {item.stat}
                  </p>
                  <p className="text-sm text-muted-foreground font-semibold mt-1.5 uppercase tracking-wider">
                    {item.statLabel}
                  </p>
                </div>

                {/* Content */}
                <h3 className="text-xl font-bold mb-3 tracking-tight">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>

                {/* Bottom shine */}
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-700" />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ──────────────────── CTA BANNER ──────────────────── */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 md:px-8 max-w-4xl">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            variants={scaleIn}
            className="relative rounded-[3rem] overflow-hidden shadow-[0_20px_50px_-12px_rgba(37,99,235,0.4)]"
          >
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#818CF8]" />

            {/* Pattern overlay */}
            <div
              className="absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage:
                  "radial-gradient(circle, white 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />

            {/* Glow accents */}
            <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-white/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-white/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 px-5 py-10 sm:px-8 sm:py-16 lg:px-20 lg:py-24 text-center">
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-4 sm:mb-6 text-balance">
                Ready to Transform Your Healthcare?
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-blue-100 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed font-medium">
                Join our growing network of patients and clinicians who use 
                MedAssist AI to make smarter, faster, and more confident health
                decisions.
              </p>
              <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-5 justify-center items-stretch sm:items-center">
                <Link href="/register" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="rounded-full h-14 px-10 text-base bg-white text-[#2563EB] hover:bg-blue-50 shadow-xl shadow-black/10 font-bold transition-all group w-full sm:w-auto"
                  >
                    Get Started Today
                    <Zap className="h-5 w-5 ml-2 group-hover:scale-110 transition-transform" />
                  </Button>
                </Link>
                <Link href="/contact" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full h-14 px-10 text-base bg-transparent border-white/40 text-white hover:bg-white/10 font-bold shadow-sm w-full sm:w-auto transition-colors"
                  >
                    Contact Sales
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
