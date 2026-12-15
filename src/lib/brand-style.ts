import type { Brand } from "@/types/database";

export interface BrandBgPreset {
  label: string;
  value: string;
}

export const BRAND_BG_PRESETS: BrandBgPreset[] = [
  { label: "Auto", value: "" },
  { label: "White", value: "#FFFFFF" },
  { label: "Light", value: "#F3F4F6" },
  { label: "Charcoal", value: "#2B2B2B" },
  { label: "Black", value: "#111827" },
  { label: "Samsung Blue", value: "#1E40AF" },
  { label: "Vivo Blue", value: "#3B63D6" },
  { label: "OnePlus Red", value: "#DC2626" },
  { label: "Qatar Maroon", value: "#8A1538" },
  { label: "Xiaomi Orange", value: "#FF6900" },
];

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeHexColor(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return null;
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function isDarkHexColor(hex: string): boolean {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return false;
  const r = Number.parseInt(normalized.slice(1, 3), 16);
  const g = Number.parseInt(normalized.slice(3, 5), 16);
  const b = Number.parseInt(normalized.slice(5, 7), 16);
  // Relative luminance (ITU-R BT.601)
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness < 150;
}

function getDefaultBrandPaletteColor(name: string, slug: string): string {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes("apple") || key.includes("iphone")) return "#2B2B2B";
  if (key.includes("samsung") || key.includes("galaxy")) return "#1E40AF";
  if (key.includes("honor")) return "#F3F4F6";
  if (key.includes("oppo")) return "#2E2E2E";
  if (key.includes("oneplus") || key.includes("one-plus")) return "#DC2626";
  if (key.includes("nothing")) return "#3A3A3A";
  if (key.includes("vivo")) return "#3B63D6";
  if (key.includes("xiaomi") || key.includes("redmi") || key.includes("poco")) return "#FF6900";
  if (key.includes("google") || key.includes("pixel")) return "#F5F6F8";
  if (key.includes("motorola") || key.includes("moto")) return "#2F2F2F";
  if (key.includes("huawei")) return "#C8102E";
  if (key.includes("anker") || key.includes("soundcore")) return "#0284C7";
  if (key.includes("jbl")) return "#EA580C";
  if (key.includes("sony")) return "#111827";
  if (key.includes("realme")) return "#FACC15";
  if (key.includes("nokia")) return "#1D4ED8";
  return "#8A1538";
}

export interface ResolvedBrandCircleStyle {
  bgColor: string;
  isDark: boolean;
  needsLightBorder: boolean;
}

/**
 * Resolves the circular badge background and contrast style for a brand.
 * - Explicit CMS `bg_color` always takes priority.
 * - If a logo image is uploaded with no custom `bg_color`, defaults to crisp `#FFFFFF`.
 * - If no logo image is uploaded yet, uses a curated recognizable brand color palette.
 */
export function resolveBrandCircleStyle(
  brand: Pick<Brand, "name" | "slug" | "logo_url" | "bg_color">
): ResolvedBrandCircleStyle {
  const explicitColor = normalizeHexColor(brand.bg_color);
  const bgColor =
    explicitColor ??
    (brand.logo_url ? "#FFFFFF" : getDefaultBrandPaletteColor(brand.name, brand.slug));

  const isDark = isDarkHexColor(bgColor);
  const needsLightBorder =
    bgColor === "#FFFFFF" ||
    bgColor === "#F3F4F6" ||
    bgColor === "#F5F6F8" ||
    bgColor === "#F8FAFC" ||
    !isDark;

  return {
    bgColor,
    isDark,
    needsLightBorder,
  };
}
