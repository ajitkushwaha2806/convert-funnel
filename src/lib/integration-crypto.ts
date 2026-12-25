import crypto from "crypto";

function getEncryptionKey(): Buffer {
  const rawSecret =
    process.env.INTEGRATION_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    process.env.MONGODB_URI ||
    "leadio-dev-integration-secret-key";
  return crypto.scryptSync(rawSecret, "leadio-razorpay-v1", 32);
}

/**
 * Encrypts a sensitive credential using AES-256-GCM.
 * Returns `ivHex:authTagHex:cipherHex`.
 */
export function encryptIntegrationSecret(plainText: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts an AES-256-GCM payload created by `encryptIntegrationSecret`.
 */
export function decryptIntegrationSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted secret format");
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * One-way SHA-256 hash for credential fingerprinting / verification.
 */
export function hashIntegrationSecret(plainText: string): string {
  return crypto.createHash("sha256").update(plainText).digest("hex");
}

/**
 * Masks a key/secret keeping only prefix (optional) and last 4 characters.
 */
export function maskCredential(value: string, keepPrefix = false): string {
  const clean = value.trim();
  if (!clean) return "";
  const tail = clean.slice(-4);
  if (keepPrefix && clean.includes("_")) {
    const parts = clean.split("_");
    const prefix = parts.slice(0, 2).join("_");
    return `${prefix}_••••${tail}`;
  }
  return `••••••••${tail}`;
}
