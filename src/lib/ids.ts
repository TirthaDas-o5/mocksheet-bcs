import crypto from "crypto";

const EXAM_ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Generate an 8-character lowercase alphanumeric exam ID (e.g. "bcs89x2a"). */
export function generateExamId(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let id = "";
  for (let i = 0; i < length; i++) {
    id += EXAM_ID_ALPHABET[bytes[i] % EXAM_ID_ALPHABET.length];
  }
  return id;
}

/** Generate a prefixed admin secret token (e.g. "sec_9f8a7b6c5d4e3f2a"). */
export function generateAdminSecret(): string {
  return `sec_${crypto.randomBytes(8).toString("hex")}`;
}

/** Constant-time string comparison to avoid timing leaks on admin secret checks. */
export function secretsEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
