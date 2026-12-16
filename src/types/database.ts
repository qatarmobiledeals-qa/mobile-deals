export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Category {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  description: string | null;
  description_ar?: string | null;
  image_url: string | null;
  icon_name: string | null;
  display_order: number;
  is_active: boolean;
  is_arabic_reviewed?: boolean;
  arabic_updated_at?: string | null;
  translation_metadata?: TranslationMetadata | null;
  created_at: string;
  updated_at: string;
}

export interface Brand {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  logo_url: string | null;
  display_order?: number | null;
  bg_color?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  name_ar?: string | null;
  sku: string | null;
  price: number | null;
  compare_at_price: number | null;
  stock: number;
  attributes: Record<string, string>;
  created_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  cloudinary_public_id: string | null;
  image_url: string;
  alt_text: string | null;
  alt_text_ar?: string | null;
  display_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface TranslationFieldMetadata {
  source?: "manual";
  reviewed?: boolean;
  updated_at?: string;
  [key: string]: unknown;
}

export type TranslationMetadata = Record<string, TranslationFieldMetadata>;

export interface Product {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  brand_id: string | null;
  category_id: string | null;
  short_description: string | null;
  short_description_ar?: string | null;
  description: string | null;
  description_ar?: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  warranty: string | null;
  warranty_ar?: string | null;
  free_gift: string | null;
  free_gift_ar?: string | null;
  badge_text: string | null;
  badge_text_ar?: string | null;
  is_featured: boolean;
  is_best_deal: boolean;
  is_today_deal: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  deal_ends_at: string | null;
  specifications: Record<string, string>;
  specifications_ar?: Record<string, string> | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Arabic translation tracking
  is_arabic_reviewed?: boolean;
  arabic_updated_at?: string | null;
  translation_metadata?: TranslationMetadata | null;
  // Joins
  brand?: Brand | null;
  category?: Category | null;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
}

export interface Banner {
  id: string;
  title: string | null;
  title_ar?: string | null;
  highlighted_text: string | null;
  highlighted_text_ar?: string | null;
  description: string | null;
  description_ar?: string | null;
  primary_cta_text: string | null;
  primary_cta_text_ar?: string | null;
  primary_cta_link: string | null;
  secondary_cta_text: string | null;
  secondary_cta_text_ar?: string | null;
  secondary_cta_link: string | null;
  desktop_image_url: string;
  mobile_image_url: string | null;
  cloudinary_public_id: string | null;
  position: string;
  display_order: number;
  is_active: boolean;
  is_arabic_reviewed?: boolean;
  arabic_updated_at?: string | null;
  translation_metadata?: TranslationMetadata | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id?: string;
  order_id?: string;
  product_id: string | null;
  product_name: string;
  variant_name: string | null;
  price: number;
  quantity: number;
  total_price: number;
  product_image_url?: string | null;
  created_at?: string;
}

export type OrderSource = "website_cod" | "whatsapp" | "in_store";
export type OrderPointsStatus = "none" | "pending" | "approved" | "rejected" | "reversed";

export interface Order {
  id: string;
  order_reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  area: string;
  zone: string | null;
  street: string | null;
  building: string | null;
  delivery_notes: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  payment_method: string;
  customer_id?: string | null;
  order_source?: OrderSource;
  points_earned?: number;
  points_status?: OrderPointsStatus;
  points_approved_at?: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}

export interface LoyaltyProgramSettings {
  enabled: boolean;
  program_name: string;
  program_name_ar?: string | null;
  points_per_qar: number;
  terms_en?: string | null;
  terms_ar?: string | null;
}

export interface Customer {
  id: string;
  phone_normalized: string;
  phone_display: string;
  full_name: string;
  email: string | null;
  is_registered: boolean;
  points_balance: number;
  pending_points: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  notes: string | null;
  last_order_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PointsTransactionType = "earn" | "redeem" | "adjust" | "reverse" | "refund";

export interface PointsTransaction {
  id: string;
  customer_id: string;
  order_id: string | null;
  redemption_id: string | null;
  type: PointsTransactionType;
  points_delta: number;
  balance_after: number;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface RewardProduct {
  id: string;
  linked_product_id: string | null;
  title: string;
  title_ar: string | null;
  description: string | null;
  description_ar: string | null;
  image_url: string;
  points_cost: number;
  stock: number;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type RedemptionStatus = "pending" | "approved" | "delivered" | "rejected";

export interface RewardRedemption {
  id: string;
  reference_no: string;
  customer_id: string;
  reward_product_id: string | null;
  reward_title: string;
  reward_image_url: string | null;
  points_spent: number;
  status: RedemptionStatus;
  delivery_method: "delivery" | "pickup";
  customer_name: string;
  customer_phone: string;
  area: string | null;
  delivery_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  store_name: string;
  store_name_ar?: string | null;
  whatsapp_number: string;
  support_phone: string;
  store_email: string;
  currency: string;
  shipping_charge?: number;
  free_delivery_threshold?: number;
  announcement_bar?: {
    enabled: boolean;
    items: string[];
    items_ar?: string[];
  };
  trust_badges?: {
    items: Array<{
      title: string;
      title_ar?: string | null;
      subtitle?: string;
      subtitle_ar?: string | null;
      icon: string;
    }>;
  };
  homepage_spotlight?: {
    enabled: boolean;
    show_new_badge: boolean;
    show_new_trending_col?: boolean;
    show_hero_picks_col?: boolean;
    show_in_focus_col?: boolean;
  };
  loyalty_program?: LoyaltyProgramSettings;
}

export interface CartItem {
  productId: string;
  productName: string;
  productNameAr?: string | null;
  productSlug: string;
  variantId?: string | null;
  variantName?: string | null;
  variantNameAr?: string | null;
  price: number;
  quantity: number;
  imageUrl: string;
}

export type ServiceEnquiryStatus = "pending" | "in_progress" | "completed" | "cancelled";

export interface ServiceEnquiry {
  id: string;
  reference_no: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  preferred_contact: string;
  service_type: string;
  product_name: string;
  product_model?: string | null;
  issue_description: string;
  additional_details?: string | null;
  status: ServiceEnquiryStatus;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

