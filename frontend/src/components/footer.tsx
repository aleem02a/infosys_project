"use client";

import { useState } from "react";
import Link from "next/link";
import { Brain, CheckCircle } from "lucide-react";

const Facebook = (props: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
  </svg>
);

const Twitter = (props: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const Instagram = (props: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
  </svg>
);

const Linkedin = (props: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
    <rect x="2" y="9" width="4" height="12"/>
    <circle cx="4" cy="4" r="2"/>
  </svg>
);
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export function Footer() {
  const [email, setEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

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
            <div className="flex gap-1.5 items-center">
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-11 w-11 group rounded-full hover:bg-neutral-800/10 dark:hover:bg-neutral-200/10 hover:text-foreground transition-all duration-300 hover:scale-110 active:scale-95 text-muted-foreground")}>
                <Twitter className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span className="sr-only">X (Twitter)</span>
              </a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-11 w-11 group rounded-full hover:bg-blue-600/10 hover:text-blue-600 transition-all duration-300 hover:scale-110 active:scale-95 text-muted-foreground")}>
                <Facebook className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span className="sr-only">Facebook</span>
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-11 w-11 group rounded-full hover:bg-pink-500/10 hover:text-pink-500 transition-all duration-300 hover:scale-110 active:scale-95 text-muted-foreground")}>
                <Instagram className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span className="sr-only">Instagram</span>
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-11 w-11 group rounded-full hover:bg-blue-700/10 hover:text-blue-700 transition-all duration-300 hover:scale-110 active:scale-95 text-muted-foreground")}>
                <Linkedin className="h-5 w-5 transition-transform group-hover:scale-110" />
                <span className="sr-only">LinkedIn</span>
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
