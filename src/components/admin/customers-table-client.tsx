"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Customer } from "@/types/database";
import { formatWhatsAppNumber } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import {
  CheckCircle2,
  Coins,
  Eye,
  Search,
  ShoppingBag,
  Users,
} from "lucide-react";

export interface CustomerWithStats extends Customer {
  orders_count: number;
  total_spent: number;
}

interface CustomersTableClientProps {
  customers: CustomerWithStats[];
  programName: string;
}

export function CustomersTableClient({
  customers,
  programName,
}: CustomersTableClientProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "with_points" | "registered" | "guest">("all");

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (filter === "with_points" && c.points_balance <= 0 && c.pending_points <= 0) return false;
      if (filter === "registered" && !c.is_registered) return false;
      if (filter === "guest" && c.is_registered) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const digits = q.replace(/[^\d]/g, "");
        const matchName = c.full_name.toLowerCase().includes(q);
        const matchPhone =
          c.phone_display.toLowerCase().includes(q) ||
          (digits.length > 0 && c.phone_normalized.includes(digits));
        const matchEmail = (c.email || "").toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchEmail) return false;
      }
      return true;
    });
  }, [customers, search, filter]);

  const totalAvailable = customers.reduce((s, c) => s + Number(c.points_balance || 0), 0);
  const totalPending = customers.reduce((s, c) => s + Number(c.pending_points || 0), 0);
  const registeredCount = customers.filter((c) => c.is_registered).length;

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Total Customers
          </span>
          <p className="text-2xl font-black text-white mt-1 font-mono">{customers.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Registered Accounts
          </span>
          <p className="text-2xl font-black text-white mt-1 font-mono">{registeredCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-neutral-900/90 border border-amber-500/25">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Active {programName}
          </span>
          <p className="text-2xl font-black text-amber-300 mt-1 font-mono">
            {totalAvailable.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Pending Delivery Pts
          </span>
          <p className="text-2xl font-black text-neutral-200 mt-1 font-mono">
            {totalPending.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-neutral-900/90 border border-neutral-800 p-4 rounded-2xl">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer by name, phone (+974...), or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#8A1538]"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { key: "all", label: "All" },
              { key: "with_points", label: "Has Points" },
              { key: "registered", label: "Registered" },
              { key: "guest", label: "WhatsApp / Guest" },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                filter === f.key
                  ? "bg-[#8A1538] text-white"
                  : "bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-neutral-900/90 rounded-3xl border border-neutral-800 shadow-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Users className="w-12 h-12 mx-auto text-neutral-600 mb-3" />
            <h3 className="text-base font-bold text-white">No customers found</h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
              Customers are created automatically when they place a COD order, log in, or when you add a WhatsApp/manual order.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-800 bg-neutral-950/60 text-neutral-400 uppercase font-bold text-[10px]">
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Orders &amp; Spent</th>
                  <th className="py-3.5 px-4">{programName} Balance</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
                {filtered.map((c) => {
                  const waPhone = formatWhatsAppNumber(c.phone_normalized);
                  const waMessage = `Hello ${c.full_name} 👋\nYou currently have *${c.points_balance.toLocaleString()} ${programName}* available at Mobile Deals Qatar${
                    c.pending_points > 0
                      ? ` (plus ${c.pending_points.toLocaleString()} pts pending delivery)`
                      : ""
                  }!\n\nRedeem your points for free accessories & rewards here:\nhttps://mobiledealsqa.com/en/rewards`;

                  return (
                    <tr key={c.id} className="hover:bg-neutral-800/40">
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/admin/customers/${c.id}`}
                          className="font-bold text-white hover:text-[#ff4b77] transition-colors block text-sm"
                        >
                          {c.full_name}
                        </Link>
                        <span className="font-mono text-[11px] text-neutral-400 block">
                          {c.phone_display}
                        </span>
                        {c.email && (
                          <span className="text-[11px] text-neutral-500 block">{c.email}</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-bold text-white">
                          <ShoppingBag className="w-3.5 h-3.5 text-[#ff4b77]" />
                          <span>{c.orders_count} order(s)</span>
                        </div>
                        <span className="text-[11px] text-neutral-400 font-mono block mt-0.5">
                          QAR {c.total_spent.toLocaleString()} spent
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-black text-xs">
                          <Coins className="w-3.5 h-3.5" />
                          <span>{c.points_balance.toLocaleString()} pts</span>
                        </div>
                        <div className="text-[10px] text-neutral-400 mt-1 space-x-2">
                          {c.pending_points > 0 && (
                            <span className="text-amber-400/80">
                              +{c.pending_points.toLocaleString()} pending
                            </span>
                          )}
                          {c.lifetime_redeemed > 0 && (
                            <span>{c.lifetime_redeemed.toLocaleString()} redeemed</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {c.is_registered ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Registered
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-400 text-[10px] font-bold">
                            Guest / WhatsApp
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-bold transition-colors"
                            title="Send customer their current points balance on WhatsApp"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Tell Points</span>
                          </a>

                          <Link
                            href={`/admin/customers/${c.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>History</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
