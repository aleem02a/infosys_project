"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brain, CheckCircle } from "lucide-react";

const Facebook = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.05.29-1.73 1.76-1.73z" />
  </svg>
);

const Twitter = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const Instagram = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8A1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5a5 5 0 0 1-5 5a5 5 0 0 1-5-5a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3Z" />
  </svg>
);

const Linkedin = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <circle cx="4.5" cy="5.5" r="2.2" />
    <rect x="2.6" y="9.2" width="3.8" height="12.3" rx="0.8" />
    <path d="M9.5 9.2h3.6v1.7h.05c.5-.95 1.72-1.95 3.55-1.95 3.8 0 4.5 2.5 4.5 5.75v6.8h-3.75v-6.03c0-1.44-.03-3.29-2-3.29-2.01 0-2.31 1.57-2.31 3.19v6.13H9.5z" />
  </svg>
);
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  // Keep /ai-assistant as a clean full-viewport chat shell without marketing footer scroll
  if (pathname === "/ai-assistant") {
    return null;
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSubscribing(true);
    
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (response.ok) {
        setSubscribed(true);
        setEmail("");
        setTimeout(() => setSubscribed(false), 5000);
      }
    } catch (error) {
      console.error("Newsletter error", error);
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="w-full border-t border-border/40 bg-background pt-12 sm:pt-16 pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="container mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 md:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 sm:gap-10 lg:gap-8 mb-10 sm:mb-16">
          <div className="sm:col-span-2 lg:col-span-2 flex flex-col gap-5 sm:gap-6">
            <Link href="/" className="flex items-center gap-2 w-fit">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
                <Brain className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold tracking-tight">MedAssist AI</span>
            </Link>
            <p className="text-sm sm:text-base text-muted-foreground text-balance max-w-md leading-relaxed">
              Empowering healthcare with artificial intelligence. Predict, analyze, and manage your health seamlessly with our premium medical platform.
            </p>
            <div className="flex gap-3 items-center pt-1">
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X (Twitter)"
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-100/80 text-slate-700 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-900 hover:bg-slate-900 hover:text-white hover:shadow-md active:scale-95 dark:border-slate-700/70 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:border-white dark:hover:bg-white dark:hover:text-slate-950"
              >
                <Twitter className="h-[18px] w-[18px]" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#1877F2]/20 bg-[#1877F2]/10 text-[#1877F2] shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white hover:shadow-[0_6px_16px_rgba(24,119,242,0.3)] active:scale-95 dark:border-[#60A5FA]/25 dark:bg-[#1877F2]/15 dark:text-[#60A5FA] dark:hover:border-[#1877F2] dark:hover:bg-[#1877F2] dark:hover:text-white"
              >
                <Facebook className="h-[18px] w-[18px]" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E1306C]/20 bg-[#E1306C]/10 text-[#E1306C] shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-transparent hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] hover:text-white hover:shadow-[0_6px_16px_rgba(221,42,123,0.3)] active:scale-95 dark:border-[#F472B6]/25 dark:bg-[#EC4899]/15 dark:text-[#F472B6] dark:hover:border-transparent dark:hover:text-white"
              >
                <Instagram className="h-[18px] w-[18px]" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#0A66C2]/20 bg-[#0A66C2]/10 text-[#0A66C2] shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0A66C2] hover:bg-[#0A66C2] hover:text-white hover:shadow-[0_6px_16px_rgba(10,102,194,0.3)] active:scale-95 dark:border-[#38BDF8]/25 dark:bg-[#0EA5E9]/15 dark:text-[#38BDF8] dark:hover:border-[#0A66C2] dark:hover:bg-[#0A66C2] dark:hover:text-white"
              >
                <Linkedin className="h-[18px] w-[18px]" />
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold text-foreground">Company</h3>
            <ul className="flex flex-col gap-1.5">
              <li><Link href="/about" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">About Us</Link></li>
              <li><Link href="/careers" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Careers</Link></li>
              <li><Link href="/contact" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Contact</Link></li>
              <li><Link href="/blog" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Blog</Link></li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold text-foreground">Products</h3>
            <ul className="flex flex-col gap-1.5">
              <li><Link href="/features" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Features</Link></li>
              <li><Link href="/dashboard/symptom-checker" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Symptom Checker</Link></li>
              <li><Link href="/api-docs" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">API</Link></li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-semibold text-foreground">Resources</h3>
            <ul className="flex flex-col gap-1.5">
              <li><Link href="/help" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Help Center</Link></li>
              <li><Link href="/privacy" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">Terms of Service</Link></li>
              <li><Link href="/faq" className="inline-flex items-center min-h-[36px] text-sm sm:text-base text-muted-foreground hover:text-primary transition-colors">FAQ</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-5 pt-8 border-t border-border/40">
          <p className="text-sm text-muted-foreground text-center md:text-left" suppressHydrationWarning>
            &copy; {new Date().getFullYear()} MedAssist AI Inc. All rights reserved.
          </p>
          <form onSubmit={handleSubscribe} className="flex w-full md:w-auto md:min-w-[340px] max-w-sm items-center gap-2">
            {subscribed ? (
              <div className="flex items-center text-emerald-500 font-medium px-4 h-11">
                <CheckCircle className="h-5 w-5 mr-2 shrink-0" /> Subscribed successfully!
              </div>
            ) : (
              <>
                <Input 
                  type="email" 
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="send"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address" 
                  required
                  className="rounded-full bg-background border-border h-11 flex-1 min-w-0 px-4 shadow-sm"
                />
                <Button type="submit" disabled={isSubscribing} className="rounded-full h-11 px-5 shrink-0 font-medium shadow-md">
                  {isSubscribing ? "Wait..." : "Subscribe"}
                </Button>
              </>
            )}
          </form>
        </div>
      </div>
    </footer>
  );
}
