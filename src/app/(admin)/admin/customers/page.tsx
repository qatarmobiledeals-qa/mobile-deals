import React from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/data";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import {
  CustomersTableClient,
  CustomerWithStats,
} from "@/components/admin/customers-table-client";
import { Customer } from "@/types/database";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const supabase = createAdminClient();
  const [customersRes, ordersRes, settings] = await Promise.all([
    supabase
      .from("customers")
      .select(
        "id, phone_normalized, phone_display, full_name, email, is_registered, points_balance, pending_points, lifetime_earned, lifetime_redeemed, notes, last_order_at, created_at, updated_at"
      )
      .order("points_balance", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("customer_id, total, status")
      .not("customer_id", "is", null),
    getSiteSettings(),
  ]);

  const migrationMissing = Boolean(customersRes.error);
  const loyaltyCfg = settings.loyalty_program || DEFAULT_LOYALTY_SETTINGS;

  const statsMap = new Map<string, { count: number; spent: number }>();
  (ordersRes.data || []).forEach((row) => {
    if (!row.customer_id) return;
    const prev = statsMap.get(row.customer_id) || { count: 0, spent: 0 };
    prev.count += 1;
    if (row.status !== "cancelled") {
      prev.spent += Number(row.total || 0);
    }
    statsMap.set(row.customer_id, prev);
  });

  const customers: CustomerWithStats[] = ((customersRes.data as Customer[]) || []).map((c) => {
    const st = statsMap.get(c.id) || { count: 0, spent: 0 };
    return {
      ...c,
      orders_count: st.count,
      total_spent: st.spent,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Customers &amp; {loyaltyCfg.program_name} CRM
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 font-medium">
          View every customer&apos;s purchase history, available &amp; pending points, adjust bonuses, and notify them on WhatsApp in 1 click.
        </p>
      </div>

      {migrationMissing ? (
        <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-amber-300 text-sm">
              Database Migration Required for Loyalty &amp; Customers
            </p>
            <p>
              Run <code className="font-mono bg-black/40 px-1.5 py-0.5 rounded">supabase/migrations/20261216_loyalty_points_system.sql</code> in your Supabase SQL Editor, then refresh this page.
            </p>
          </div>
        </div>
      ) : (
        <CustomersTableClient customers={customers} programName={loyaltyCfg.program_name} />
      )}
    </div>
  );
}
