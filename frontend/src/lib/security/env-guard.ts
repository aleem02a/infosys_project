import { NextResponse } from "next/server";

/**
 * Environment Guard & Security Headers Utility
 * Ensures API Keys are validated server-side and security headers are enforced.
 */

export interface EnvValidationResult {
  isValid: boolean;
  missingKeys: string[];
}

/**
 * Validates that required server-side environment keys are set
 */
export function validateEnvKeys(requiredKeys: string[]): EnvValidationResult {
  const missingKeys: string[] = [];

  for (const key of requiredKeys) {
    const val = process.env[key];
    if (!val || val.trim() === "") {
      missingKeys.push(key);
    }
  }

  return {
    isValid: missingKeys.length === 0,
    missingKeys,
  };
}

/**
 * Applies security headers to NextResponse (HSTS, CSP, X-Frame-Options, etc.)
 */
export function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload"
  );
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://api.groq.com;"
  );

  return response;
}
