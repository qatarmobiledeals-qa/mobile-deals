import React from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/data";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import { OrderTableClient } from "@/components/admin/order-table-client";
import {
  ManualOrderCustomerOption,
  ManualOrderModal,
  ManualOrderProductOption,
} from "@/components/admin/manual-order-modal";
import { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const supabase = createAdminClient();
  const [ordersRes, productsRes, customersRes, settings] = await Promise.all([
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("id, name, price, product_images(image_url, is_primary)")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("customers")
      .select("id, full_name, phone_display, phone_normalized, email, points_balance")
      .order("updated_at", { ascending: false })
      .limit(300),
    getSiteSettings(),
  ]);

  const orders = (ordersRes.data as Order[]) || [];
  const productOptions: ManualOrderProductOption[] = (productsRes.data || []).map((p) => {
    const imgs = (p.product_images as Array<{ image_url: string; is_primary: boolean }> | null) || [];
    const primary = imgs.find((i) => i.is_primary) || imgs[0];
    return {
      id: p.id,
      name: p.name,
      price: Number(p.price || 0),
      imageUrl: primary?.image_url || null,
    };
  });
  const customerOptions: ManualOrderCustomerOption[] =
    (customersRes.data as ManualOrderCustomerOption[]) || [];

  const loyaltyCfg = settings.loyalty_program || DEFAULT_LOYALTY_SETTINGS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            COD &amp; WhatsApp Orders
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 font-medium">
            Approve deliveries to credit {loyaltyCfg.program_name}, reject fake COD orders, or log WhatsApp/in-store purchases.
          </p>
        </div>

        <ManualOrderModal
          products={productOptions}
          customers={customerOptions}
          pointsPerQar={loyaltyCfg.points_per_qar}
          programName={loyaltyCfg.program_name}
        />
      </div>

      <OrderTableClient initialOrders={orders} />
    </div>
  );
}
