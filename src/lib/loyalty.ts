import crypto from "crypto";
import type { LoyaltyProgramSettings } from "../types/database";

export const CUSTOMER_COOKIE_NAME = "md_customer_session";

export interface CustomerSessionPayload {
  customerId: string;
  phone: string;
  name: string;
  role: "customer";
  loggedAt: string;
}

export const DEFAULT_LOYALTY_SETTINGS: LoyaltyProgramSettings = {
  enabled: true,
  program_name: "DealPoints",
  program_name_ar: "نقاط ديلز",
  points_per_qar: 1,
  terms_en:
    "1. Earn 1 DealPoint for every 1 QAR spent on eligible products (excluding delivery fees).\n" +
    "2. Points from Cash on Delivery (COD) and WhatsApp orders are credited once delivery is confirmed and approved by our team.\n" +
    "3. Points are linked to your Qatar mobile number — sign in anytime to view your balance and history.\n" +
    "4. Redeem available points for exclusive accessories and reward products on the Rewards page.\n" +
    "5. Returned or cancelled orders will have their associated points reversed. Points cannot be exchanged for cash.",
  terms_ar:
    "1. اكسب نقطة ديلز واحدة مقابل كل 1 ريال قطري تنفقه على المنتجات المؤهلة (لا يشمل رسوم التوصيل).\n" +
    "2. يتم اعتماد نقاط طلبات الدفع عند الاستلام وطلبات واتساب بعد تأكيد التوصيل وموافقة الإدارة.\n" +
    "3. ترتبط النقاط برقم جوالك القطري — سجّل الدخول في أي وقت لمتابعة رصيدك وسجل طلباتك.\n" +
    "4. يمكنك استبدال النقاط المتاحة بمنتجات وهدايا حصرية من صفحة المكافآت.\n" +
    "5. في حال إلغاء أو إرجاع الطلب يتم خصم النقاط المرتبطة به. لا يمكن استبدال النقاط بمبالغ نقدية.",
};

/**
 * Normalizes a Qatar (or international) mobile number into canonical digits-only form (e.g. "97433626937").
 */
export function normalizeQatarPhone(raw: string): string {
  const digits = (raw || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  const noLeadingZeros = digits.startsWith("00") ? digits.slice(2) : digits;
  if (noLeadingZeros.length === 8) {
    return `974${noLeadingZeros}`;
  }
  return noLeadingZeros;
}

/**
 * Formats a normalized phone number for clean human display (e.g. "+974 33626937").
 */
export function formatQatarPhoneDisplay(raw: string): string {
  const norm = normalizeQatarPhone(raw);
  if (!norm) return "";
  if (norm.startsWith("974") && norm.length === 11) {
    return `+974 ${norm.slice(3)}`;
  }
  return `+${norm}`;
}

/**
 * Calculates loyalty points earned on an order subtotal (default 1 QAR = 1 Point).
 */
export function calculateOrderPoints(subtotal: number, pointsPerQar = 1): number {
  const safeSubtotal = Number(subtotal);
  const safeRate = Number(pointsPerQar);
  if (!Number.isFinite(safeSubtotal) || safeSubtotal <= 0) return 0;
  if (!Number.isFinite(safeRate) || safeRate <= 0) return 0;
  return Math.floor(safeSubtotal * safeRate);
}

/**
 * Returns the localized program name.
 */
export function getProgramName(
  settings: LoyaltyProgramSettings | undefined,
  locale: string
): string {
  const s = settings || DEFAULT_LOYALTY_SETTINGS;
  if (locale === "ar") {
    return s.program_name_ar?.trim() || s.program_name || DEFAULT_LOYALTY_SETTINGS.program_name_ar!;
  }
  return s.program_name?.trim() || DEFAULT_LOYALTY_SETTINGS.program_name;
}

/**
 * Password / PIN hashing using Node's native scrypt + per-user random salt.
 */
export function hashCustomerPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyCustomerPassword(
  password: string,
  storedHash: string | null | undefined
): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hashHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function getCustomerSessionSecret(): string {
  return (
    process.env.CUSTOMER_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "mobile-deals-qatar-customer-session-fallback"
  );
}

/**
 * Signs a customer session cookie payload with HMAC-SHA256.
 */
export function signCustomerToken(payload: CustomerSessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getCustomerSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

/**
 * Cryptographically verifies a customer session token.
 */
export function verifyCustomerToken(token: string | undefined | null): CustomerSessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  try {
    const expected = crypto
      .createHmac("sha256", getCustomerSessionSecret())
      .update(data)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed || parsed.role !== "customer" || !parsed.customerId || !parsed.phone) {
      return null;
    }
    return parsed as CustomerSessionPayload;
  } catch {
    return null;
  }
}
