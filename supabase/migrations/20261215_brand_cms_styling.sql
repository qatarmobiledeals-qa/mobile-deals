-- =====================================================================
-- MIGRATION: Brand CMS Display Order & Circle Background Styling
-- File: 20261215_brand_cms_styling.sql
-- Target: PostgreSQL / Supabase
--
-- Description:
--   Adds CMS-editable storefront presentation fields to public.brands:
--     - display_order: controls sequence in homepage & shop brand strips
--     - bg_color: optional hex background color for circular brand badges
--
-- Safety Guarantees:
--   - 100% additive using "ADD COLUMN IF NOT EXISTS"
--   - Nullable / non-breaking defaults; zero impact on existing rows
--   - Idempotent: safe to run multiple times
-- =====================================================================

ALTER TABLE public.brands
    ADD COLUMN IF NOT EXISTS display_order INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS bg_color TEXT;

CREATE INDEX IF NOT EXISTS idx_brands_active_order
    ON public.brands(is_active, display_order, name);
