import crypto from "crypto";

/**
 * AES-256-GCM Encryption Engine for MedAssist Backend & Database Security
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // Standard IV length for GCM (96 bits)
const SALT_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Derives a 32-byte key using PBKDF2 from a master secret or fallback
 */
function getDerivedKey(secretKey: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(secretKey, salt, 100000, 32, "sha256");
}

/**
 * Encrypts arbitrary text or data payload using AES-256-GCM
 */
export function encryptData(plainText: string): {
  encrypted: string;
  iv: string;
  tag: string;
  salt: string;
} {
  const secretKey =
    process.env.ENCRYPTION_SECRET ||
    process.env.GROQ_API_KEY ||
    "medassist-fallback-secure-master-key-32b";

  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = getDerivedKey(secretKey, salt);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  let encrypted = cipher.update(plainText, "utf8", "hex");
  encrypted += cipher.final("hex");

  const tag = cipher.getAuthTag().toString("hex");

  return {
    encrypted,
    iv: iv.toString("hex"),
    tag,
    salt: salt.toString("hex"),
  };
}

/**
 * Decrypts AES-256-GCM payload with authentication tag verification
 */
export function decryptData(payload: {
  encrypted: string;
  iv: string;
  tag: string;
  salt: string;
}): string {
  const secretKey =
    process.env.ENCRYPTION_SECRET ||
    process.env.GROQ_API_KEY ||
    "medassist-fallback-secure-master-key-32b";

  const salt = Buffer.from(payload.salt, "hex");
  const key = getDerivedKey(secretKey, salt);
  const iv = Buffer.from(payload.iv, "hex");
  const tag = Buffer.from(payload.tag, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(payload.encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

/**
 * Fast SHA-256 hash helper for anonymizing sensitive identifiers
 */
export function hashIdentifier(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}
