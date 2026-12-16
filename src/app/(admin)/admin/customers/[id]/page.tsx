import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/data";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import { formatWhatsAppNumber } from "@/lib/whatsapp";
import { CustomerDetailActions } from "@/components/admin/customer-detail-actions";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import {
  Customer,
  Order,
  PointsTransaction,
  RewardRedemption,
} from "@/types/database";
import {
  ArrowLeft,
  Coins,
  Gift,
  History,
  ShoppingBag,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();

  const [custRes, ordersRes, txRes, redemptionsRes, settings] = await Promise.all([
    supabase
      .from("customers")
      .select(
        "id, phone_normalized, phone_display, full_name, email, is_registered, points_balance, pending_points, lifetime_earned, lifetime_redeemed, notes, last_order_at, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("points_transactions")
      .select("*")
      .eq("customer_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("reward_redemptions")
      .select("*")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
    getSiteSettings(),
  ]);

  if (custRes.error || !custRes.data) {
    notFound();
  }

  const customer = custRes.data as Customer;
  const orders = (ordersRes.data as Order[]) || [];
  const transactions = (txRes.data as PointsTransaction[]) || [];
  const redemptions = (redemptionsRes.data as RewardRedemption[]) || [];
  const programName = settings.loyalty_program?.program_name || DEFAULT_LOYALTY_SETTINGS.program_name;

  const waPhone = formatWhatsAppNumber(customer.phone_normalized);
  const waMsg = `Hello ${customer.full_name} 👋\nYour current *${programName}* balance at Mobile Deals Qatar is *${customer.points_balance.toLocaleString()} points*${
    customer.pending_points > 0
      ? ` (+ ${customer.pending_points.toLocaleString()} pts pending delivery)`
      : ""
  }.\n\nView your account or redeem rewards here:\nhttps://mobiledealsqa.com/en/rewards`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Customers</span>
        </Link>

        <a
          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md"
        >
          <WhatsAppIcon className="w-4 h-4 fill-white" />
          <span>Send Points Update on WhatsApp</span>
        </a>
      </div>

      {/* Customer Profile + Wallet KPIs */}
      <div className="p-6 rounded-3xl bg-neutral-900/90 border border-neutral-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-white">{customer.full_name}</h1>
            <p className="text-xs text-neutral-400 font-mono mt-0.5">
              {customer.phone_display} {customer.email ? `• ${customer.email}` : ""}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border self-start ${
              customer.is_registered
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                : "bg-neutral-800 border-neutral-700 text-neutral-400"
            }`}
          >
            {customer.is_registered ? "Registered Portal Account" : "Guest / WhatsApp Customer"}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25">
            <span className="text-[11px] font-bold uppercase text-amber-400">Available {programName}</span>
            <p className="text-2xl font-black text-amber-300 font-mono mt-1">
              {customer.points_balance.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
            <span className="text-[11px] font-bold uppercase text-neutral-400">Pending Delivery</span>
            <p className="text-2xl font-black text-white font-mono mt-1">
              {customer.pending_points.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
            <span className="text-[11px] font-bold uppercase text-emerald-400">Lifetime Earned</span>
            <p className="text-2xl font-black text-emerald-300 font-mono mt-1">
              {customer.lifetime_earned.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
            <span className="text-[11px] font-bold uppercase text-neutral-400">Lifetime Redeemed</span>
            <p className="text-2xl font-black text-neutral-200 font-mono mt-1">
              {customer.lifetime_redeemed.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Admin Controls: Adjust Points & Reset PIN */}
      <CustomerDetailActions customerId={customer.id} programName={programName} />

      {/* Purchase History */}
      <div className="p-6 rounded-3xl bg-neutral-900/90 border border-neutral-800 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#ff4b77]" />
          <span>Order History ({orders.length})</span>
        </h2>

        {orders.length === 0 ? (
          <p className="text-xs text-neutral-500">No orders recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-800 text-neutral-400 uppercase text-[10px]">
                  <th className="py-2.5 px-3">Order Ref</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3">Order Status</th>
                  <th className="py-2.5 px-3">Points</th>
                  <th className="py-2.5 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-800/30">
                    <td className="py-2.5 px-3">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-mono font-bold text-[#ff4b77] hover:underline"
                      >
                        {o.order_reference}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-neutral-300 capitalize">
                      {o.order_source === "whatsapp"
                        ? "WhatsApp"
                        : o.order_source === "in_store"
                        ? "In-Store"
                        : "Website COD"}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-white">
                      QAR {Number(o.total).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 capitalize text-neutral-300">{o.status}</td>
                    <td className="py-2.5 px-3 font-mono">
                      <span
                        className={
                          o.points_status === "approved"
                            ? "text-emerald-400 font-bold"
                            : o.points_status === "pending"
                            ? "text-amber-400 font-bold"
                            : "text-neutral-500"
                        }
                      >
                        {Number(o.points_earned || 0).toLocaleString()} pts ({o.points_status || "none"})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-neutral-400">
                      {new Date(o.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Points Ledger & Redemptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-neutral-900/90 border border-neutral-800 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            <span>{programName} Ledger ({transactions.length})</span>
          </h2>

          {transactions.length === 0 ? (
            <p className="text-xs text-neutral-500">No point transactions yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-white block">
                      {tx.note || tx.type}
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      {new Date(tx.created_at).toLocaleString()} &bull; Bal: {tx.balance_after.toLocaleString()} pts
                    </span>
                  </div>
                  <span
                    className={`font-mono font-black shrink-0 ${
                      tx.points_delta >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {tx.points_delta >= 0 ? "+" : ""}
                    {tx.points_delta.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-3xl bg-neutral-900/90 border border-neutral-800 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Gift className="w-4 h-4 text-purple-400" />
            <span>Reward Redemptions ({redemptions.length})</span>
          </h2>

          {redemptions.length === 0 ? (
            <p className="text-xs text-neutral-500">No redemptions yet.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {redemptions.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-white block">{r.reward_title}</span>
                    <span className="text-[11px] text-neutral-400 font-mono">
                      #{r.reference_no} &bull; {r.delivery_method}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-amber-300 flex items-center gap-1 justify-end">
                      <Coins className="w-3 h-3" />
                      {r.points_spent.toLocaleString()}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-neutral-400">
                      {r.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
