import { NextResponse } from "next/server";

export async function GET() {
  // Simulate a slight database delay
  await new Promise((resolve) => setTimeout(resolve, 800));

  const team = [
    {
      name: "Dr. Sarah Chen",
      role: "Chief Executive Officer",
      initials: "SC",
      bio: "Former Stanford Medicine faculty with 15+ years in health-tech. Sarah founded MedAssist AI to democratize access to intelligent diagnostics worldwide.",
      gradient: "from-blue-500 to-cyan-400",
    },
    {
      name: "Dr. James Wilson",
      role: "Chief Technology Officer",
      initials: "JW",
      bio: "Ex-Google DeepMind engineer specializing in large-scale ML systems. James leads the platform architecture and real-time inference pipeline.",
      gradient: "from-violet-500 to-purple-400",
    },
    {
      name: "Dr. Priya Patel",
      role: "Head of AI Research",
      initials: "PP",
      bio: "Published 40+ papers on medical NLP and computer vision. Priya drives the R&D behind our proprietary diagnostic models.",
      gradient: "from-rose-500 to-pink-400",
    },
    {
      name: "Dr. Michael Torres",
      role: "Head of Medicine",
      initials: "MT",
      bio: "Board-certified internist and clinical-informatics fellow. Michael ensures every AI recommendation meets the highest clinical safety standards.",
      gradient: "from-amber-500 to-orange-400",
    },
  ];

  const stats = [
    { label: "Active Users", value: "1M+", icon: "Users" },
    { label: "Countries Served", value: "50+", icon: "Globe" },
    { label: "Diagnostic Accuracy", value: "99.2%", icon: "Target" },
    { label: "Availability", value: "24/7", icon: "Zap" },
  ];

  const values = [
    {
      title: "Innovation",
      description:
        "We push the boundaries of medical AI, constantly evolving our models with the latest research breakthroughs.",
      icon: "Lightbulb",
      gradient: "from-blue-500/20 to-cyan-500/20",
      border: "border-blue-500/30",
      iconColor: "text-blue-400",
    },
    {
      title: "Trust",
      description:
        "Patient safety is non-negotiable. Every recommendation is clinically validated, explainable, and transparent.",
      icon: "Shield",
      gradient: "from-emerald-500/20 to-green-500/20",
      border: "border-emerald-500/30",
      iconColor: "text-emerald-400",
    },
    {
      title: "Accessibility",
      description:
        "World-class diagnostics should be available to everyone—regardless of geography, language, or income.",
      icon: "Globe",
      gradient: "from-violet-500/20 to-purple-500/20",
      border: "border-violet-500/30",
      iconColor: "text-violet-400",
    },
    {
      title: "Excellence",
      description:
        "We hold ourselves to the highest clinical and engineering standards, because lives depend on precision.",
      icon: "Award",
      gradient: "from-amber-500/20 to-orange-500/20",
      border: "border-amber-500/30",
      iconColor: "text-amber-400",
    },
  ];

  return NextResponse.json({ team, stats, values });
}
