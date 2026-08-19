import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getAdminAuth } from "@/lib/firebase/admin";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Valid email address is required" },
        { status: 400 }
      );
    }

    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_APP_PASSWORD;

    if (!emailUser || !emailPass) {
      return NextResponse.json(
        { error: "Email server credentials are not configured on backend." },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    let resetLink = "";
    let isUserRegistered = true;
    const adminAuth = getAdminAuth();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:6700";

    if (adminAuth) {
      try {
        const actionCodeSettings = {
          url: `${appUrl}/reset-password`,
          handleCodeInApp: true,
        };
        resetLink = await adminAuth.generatePasswordResetLink(email, actionCodeSettings);
      } catch (err: any) {
        console.warn("Firebase Admin reset link notice:", err?.message);
        if (err?.code === "auth/user-not-found") {
          isUserRegistered = false;
        }
      }
    }

    // CASE 1: User is NOT registered in Firebase Auth yet -> Send invitation & sign up email
    if (!isUserRegistered) {
      const registerLink = `${appUrl}/register`;
      const mailOptions = {
        from: `"MedAssist AI Support" <${emailUser}>`,
        to: email,
        subject: "👋 Welcome to MedAssist AI - Create Your Account",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h1 style="color: #2563eb; margin: 0; font-size: 24px;">MedAssist AI</h1>
              <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Smart Healthcare & Diagnostic System</p>
            </div>
            <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 12px;">Password Reset Request</h2>
            <p style="color: #334155; line-height: 1.6; font-size: 14px;">
              Hello,<br/><br/>
              We received a password reset request for <strong>${email}</strong>, but there is no MedAssist AI account associated with this email address yet.
            </p>
            <p style="color: #334155; line-height: 1.6; font-size: 14px;">
              You can create a free account right now to access your AI Symptom Checker & Patient Dashboard:
            </p>
            <div style="text-align: center; margin: 28px 0;">
              <a href="${registerLink}" target="_blank" style="background-color: #2563eb; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">
                Register Free Account
              </a>
            </div>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
            <p style="color: #94a3b8; font-size: 11px; text-align: center;">
              &copy; ${new Date().getFullYear()} MedAssist AI Platform. All rights reserved.
            </p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);

      return NextResponse.json({
        success: true,
        message: "Invitation email sent to register account.",
      });
    }

    // Fallback URL if Admin SDK link generation fails
    if (!resetLink) {
      resetLink = `${appUrl}/reset-password`;
    }

    // CASE 2: User IS registered -> Send password reset email
    const mailOptions = {
      from: `"MedAssist AI Support" <${emailUser}>`,
      to: email,
      subject: "🔒 Reset Your MedAssist AI Password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="color: #2563eb; margin: 0; font-size: 24px;">MedAssist AI</h1>
            <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Smart Healthcare & Diagnostic System</p>
          </div>
          <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 12px;">Password Reset Request</h2>
          <p style="color: #334155; line-height: 1.6; font-size: 14px;">
            Hello,<br/><br/>
            We received a request to reset your password for your <strong>MedAssist AI</strong> account. Click the button below to set a new password:
          </p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${resetLink}" target="_blank" style="background-color: #2563eb; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">
              Reset Password Now
            </a>
          </div>
          <p style="color: #64748b; font-size: 12px; line-height: 1.5;">
            If you did not request a password reset, you can safely ignore this email. Your account remains secure.<br/><br/>
            Direct Link: <a href="${resetLink}" style="color: #2563eb;">${resetLink}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 11px; text-align: center;">
            &copy; ${new Date().getFullYear()} MedAssist AI Platform. All rights reserved.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({
      success: true,
      message: "Password reset link sent directly to your email inbox.",
    });
  } catch (error: any) {
    console.error("Custom reset password API error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to send reset email. Please try again." },
      { status: 500 }
    );
  }
}
