-- ============================================================================
-- MOBILE DEALS QATAR - LOYALTY POINTS & REWARDS SYSTEM (DealPoints)
-- Fully additive migration: zero breaking changes to existing tables/orders.
-- Run this in Supabase SQL Editor.
-- ============================================================================

-- 1. CUSTOMERS (Phone-first identity for COD, WhatsApp, Walk-in & Website Accounts)
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_normalized TEXT UNIQUE NOT NULL,
    phone_display TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    password_hash TEXT,
    is_registered BOOLEAN NOT NULL DEFAULT false,
    points_balance INT NOT NULL DEFAULT 0,
    pending_points INT NOT NULL DEFAULT 0,
    lifetime_earned INT NOT NULL DEFAULT 0,
    lifetime_redeemed INT NOT NULL DEFAULT 0,
    notes TEXT,
    last_order_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone_normalized);
CREATE INDEX IF NOT EXISTS idx_customers_points ON public.customers(points_balance DESC);
CREATE INDEX IF NOT EXISTS idx_customers_created ON public.customers(created_at DESC);

-- 2. REWARD PRODUCTS (Supports BOTH linked store products AND standalone reward uploads)
CREATE TABLE IF NOT EXISTS public.reward_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    linked_product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    title_ar TEXT,
    description TEXT,
    description_ar TEXT,
    image_url TEXT NOT NULL,
    points_cost INT NOT NULL CHECK (points_cost > 0),
    stock INT NOT NULL DEFAULT 10,
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reward_products_active ON public.reward_products(is_active, display_order, points_cost);

-- 3. REWARD REDEMPTIONS (Customer redemption orders managed in Admin)
CREATE TABLE IF NOT EXISTS public.reward_redemptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_no TEXT UNIQUE NOT NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
    reward_product_id UUID REFERENCES public.reward_products(id) ON DELETE SET NULL,
    reward_title TEXT NOT NULL,
    reward_image_url TEXT,
    points_spent INT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    delivery_method TEXT NOT NULL DEFAULT 'delivery',
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    area TEXT,
    delivery_notes TEXT,
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reward_redemptions_customer ON public.reward_redemptions(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_status ON public.reward_redemptions(status, created_at DESC);

-- 4. ADDITIVE LOYALTY COLUMNS ON EXISTING ORDERS TABLE
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_source TEXT NOT NULL DEFAULT 'website_cod',
  ADD COLUMN IF NOT EXISTS points_earned INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS points_status TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS points_approved_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_points_status ON public.orders(points_status);

-- 5. POINTS TRANSACTIONS LEDGER (Immutable audit trail of every point movement)
CREATE TABLE IF NOT EXISTS public.points_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    redemption_id UUID REFERENCES public.reward_redemptions(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    points_delta INT NOT NULL,
    balance_after INT NOT NULL,
    note TEXT,
    created_by TEXT DEFAULT 'system',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_points_tx_customer ON public.points_transactions(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_points_tx_order ON public.points_transactions(order_id);

-- 6. ROW LEVEL SECURITY (Private PII tables accessed via server actions; rewards catalog public)
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Active Reward Products" ON public.reward_products;
CREATE POLICY "Public Read Active Reward Products"
  ON public.reward_products
  FOR SELECT
  USING (is_active = true);

-- 7. DEFAULT LOYALTY SETTINGS IN SITE_SETTINGS (Optional seed if not already set)
INSERT INTO public.site_settings (key, value, is_public)
VALUES (
  'loyalty_program',
  '{
    "enabled": true,
    "program_name": "DealPoints",
    "program_name_ar": "نقاط ديلز",
    "points_per_qar": 1,
    "terms_en": "1. Earn 1 DealPoint for every 1 QAR spent on eligible products (excluding delivery fees).\n2. Points from Cash on Delivery (COD) and WhatsApp orders are credited once delivery is confirmed and approved by our team.\n3. Points are linked to your Qatar mobile number — sign in anytime to view your balance and history.\n4. Redeem available points for exclusive accessories and reward products on the Rewards page.\n5. Returned or cancelled orders will have their associated points reversed. Points cannot be exchanged for cash.",
    "terms_ar": "1. اكسب نقطة ديلز واحدة مقابل كل 1 ريال قطري تنفقه على المنتجات المؤهلة (لا يشمل رسوم التوصيل).\n2. يتم اعتماد نقاط طلبات الدفع عند الاستلام وطلبات واتساب بعد تأكيد التوصيل وموافقة الإدارة.\n3. ترتبط النقاط برقم جوالك القطري — سجّل الدخول في أي وقت لمتابعة رصيدك وسجل طلباتك.\n4. يمكنك استبدال النقاط المتاحة بمنتجات وهدايا حصرية من صفحة المكافآت.\n5. في حال إلغاء أو إرجاع الطلب يتم خصم النقاط المرتبطة به. لا يمكن استبدال النقاط بمبالغ نقدية."
  }'::jsonb,
  true
)
ON CONFLICT (key) DO NOTHING;
