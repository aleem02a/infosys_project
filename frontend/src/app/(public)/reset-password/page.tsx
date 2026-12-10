"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, AlertCircle, ArrowLeft, KeyRound, CheckCircle2, Eye, EyeOff, ShieldCheck, Lock } from "lucide-react";
import { verifyPasswordResetCode, confirmPasswordReset } from "firebase/auth";
import { auth } from "@/lib/firebase/config";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oobCode = searchParams.get("oobCode");

  const [accountEmail, setAccountEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [verifying, setVerifying] = useState(true);
  const [invalidCode, setInvalidCode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // 1. Verify the oobCode (out-of-band reset code) on page load
  useEffect(() => {
    if (!oobCode) {
      setInvalidCode(true);
      setVerifying(false);
      return;
    }

    if (!auth) {
      setInvalidCode(true);
      setVerifying(false);
      return;
    }

    verifyPasswordResetCode(auth, oobCode)
      .then((email) => {
        setAccountEmail(email);
        setVerifying(false);
      })
      .catch((err) => {
        console.error("Invalid or expired reset code:", err);
        setInvalidCode(true);
        setVerifying(false);
      });
  }, [oobCode]);

  // 2. Submit new password
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!newPassword || newPassword.length < 6) {
      return setError("Password must be at least 6 characters long.");
    }

    if (newPassword !== confirmPassword) {
      return setError("Passwords do not match. Please check again.");
    }

    if (!oobCode || !auth) {
      return setError("Invalid session or code. Please request a new reset email.");
    }

    setLoading(true);

    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setSuccess(true);
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/expired-action-code") {
        setError("This password reset link has expired. Please request a new one.");
      } else if (err.code === "auth/invalid-action-code") {
        setError("This password reset link is invalid or has already been used.");
      } else if (err.code === "auth/weak-password") {
        setError("Password is too weak. Please use a stronger password.");
      } else {
        setError(err.message || "Failed to update password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4.5rem)] flex justify-center items-center relative overflow-hidden bg-background py-6 sm:py-12 px-4">
      {/* Background Gradients */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute -top-[30%] -right-[10%] w-[70%] h-[70%] rounded-full opacity-30 dark:opacity-20" 
          style={{ background: "radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)" }} 
        />
        <div 
          className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[60%] rounded-full opacity-30 dark:opacity-20" 
          style={{ background: "radial-gradient(circle, hsl(var(--secondary)) 0%, transparent 70%)" }} 
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 90, damping: 20, mass: 0.8 }}
        className="w-full max-w-5xl z-10"
      >
        <div className="bg-card dark:bg-slate-900/80 backdrop-blur-xl border border-border/50 rounded-3xl sm:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row-reverse">
          
          {/* Right Side - Branding */}
          <div className="hidden md:flex md:w-5/12 bg-primary/5 p-12 flex-col justify-between relative overflow-hidden border-l border-border/50">
            <div className="absolute inset-0 bg-gradient-to-bl from-primary/20 to-transparent opacity-50"></div>
            
            <div className="relative z-10">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary mb-6 shadow-lg shadow-primary/30">
                <Brain className="h-7 w-7 text-primary-foreground" />
              </div>
              <h2 className="text-3xl font-bold text-foreground mb-4">Set New Password</h2>
              <p className="text-muted-foreground">
                Your new password will be encrypted and updated directly in the MedAssist database.
              </p>
            </div>

            <div className="relative z-10 mt-12 bg-background/50 backdrop-blur-md rounded-2xl p-6 border border-border/50">
              <div className="flex items-start gap-4">
                <div className="bg-primary/20 p-3 rounded-full text-primary">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-foreground mb-1">Encrypted & Secure</h4>
                  <p className="text-sm text-muted-foreground">Once updated, your previous password will be invalidated immediately.</p>
                </div>
              </div>
            </div>
            
            <div className="absolute -bottom-24 -right-24 w-64 h-64 border border-primary/20 rounded-full"></div>
          </div>

          {/* Left Side - Form */}
          <div className="w-full md:w-7/12 p-5 sm:p-8 md:p-12 lg:p-16 flex flex-col justify-center">
            
            <Link href="/login" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit mb-8 group font-medium">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to login
            </Link>

            {/* Verifying State */}
            {verifying ? (
              <div className="py-16 text-center">
                <ShieldCheck className="w-12 h-12 text-primary mx-auto animate-pulse mb-4" />
                <h3 className="text-xl font-bold text-foreground">Verifying Reset Code...</h3>
                <p className="text-sm text-muted-foreground mt-2">Please wait a moment while we validate your link.</p>
              </div>
            ) : invalidCode ? (
              /* Invalid or Expired Code State */
              <div className="py-8">
                <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-8 text-center">
                  <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-foreground mb-2">Invalid or Expired Link</h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    This password reset link is invalid, incomplete, or has already expired. Please request a new password reset email.
                  </p>
                  <Link href="/forgot-password">
                    <Button className="rounded-xl">Request New Reset Link</Button>
                  </Link>
                </div>
              </div>
            ) : success ? (
              /* Success State */
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-8 text-center"
              >
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-foreground mb-2">Password Updated!</h3>
                <p className="text-muted-foreground mb-6">
                  Your password for <strong className="text-foreground">{accountEmail || "your account"}</strong> has been updated successfully in the database.
                </p>
                <Button 
                  onClick={() => router.push("/login")}
                  className="w-full h-12 rounded-xl text-base shadow-lg shadow-emerald-500/20 font-medium"
                >
                  Proceed to Login
                </Button>
              </motion.div>
            ) : (
              /* New Password Form */
              <div>
                <div className="flex flex-col mb-8">
                  <h1 className="text-3xl font-bold tracking-tight text-foreground">Create New Password</h1>
                  {accountEmail && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Resetting password for: <strong className="text-foreground">{accountEmail}</strong>
                    </p>
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-6">
                      <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-xl flex items-center gap-2 border border-destructive/20">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {error}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleUpdatePassword} className="space-y-6">
                  {/* New Password */}
                  <div className="space-y-2">
                    <Label htmlFor="newPassword" className="px-1 text-xs uppercase tracking-wider text-muted-foreground font-semibold">New Password</Label>
                    <div className="relative">
                      <Input 
                        id="newPassword" 
                        type={showPassword ? "text" : "password"} 
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••" 
                        className="h-12 px-4 pr-12 rounded-xl bg-background/50 backdrop-blur-sm transition-all focus:bg-background" 
                        disabled={loading}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="px-1 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Confirm New Password</Label>
                    <div className="relative">
                      <Input 
                        id="confirmPassword" 
                        type={showPassword ? "text" : "password"} 
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••" 
                        className="h-12 px-4 pr-12 rounded-xl bg-background/50 backdrop-blur-sm transition-all focus:bg-background" 
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <Button 
                      type="submit" 
                      disabled={loading || !newPassword || !confirmPassword} 
                      className="w-full h-12 rounded-xl text-base shadow-lg shadow-primary/20 hover:shadow-primary/30 font-medium transition-all active:scale-[0.98]"
                    >
                      {loading ? (
                        <motion.div 
                          className="flex items-center justify-center gap-2"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                        >
                          <Lock className="h-5 w-5 animate-spin" />
                          <span>Saving to Database...</span>
                        </motion.div>
                      ) : (
                        "Save New Password"
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            )}

          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
