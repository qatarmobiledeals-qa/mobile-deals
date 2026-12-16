"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createManualOrderAction, ManualOrderItemInput } from "@/app/actions/admin-loyalty";
import { OrderSource } from "@/types/database";
import {
  CheckCircle2,
  Coins,
  Loader2,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from "lucide-react";

export interface ManualOrderProductOption {
  id: string;
  name: string;
  price: number;
  imageUrl?: string | null;
}

export interface ManualOrderCustomerOption {
  id: string;
  full_name: string;
  phone_display: string;
  phone_normalized: string;
  email: string | null;
  points_balance: number;
}

interface ManualOrderModalProps {
  products: ManualOrderProductOption[];
  customers: ManualOrderCustomerOption[];
  pointsPerQar?: number;
  programName?: string;
}

export function ManualOrderModal({
  products,
  customers,
  pointsPerQar = 1,
  programName = "DealPoints",
}: ManualOrderModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [orderSource, setOrderSource] = useState<OrderSource>("whatsapp");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [area, setArea] = useState("Doha - Qatar");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [creditPointsNow, setCreditPointsNow] = useState(true);

  const [customerSearch, setCustomerSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [items, setItems] = useState<ManualOrderItemInput[]>([]);

  // Custom item quick-add
  const [customTitle, setCustomTitle] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [customQty, setCustomQty] = useState("1");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchedCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers.slice(0, 6);
    return customers
      .filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          c.phone_display.toLowerCase().includes(q) ||
          c.phone_normalized.includes(q.replace(/[^\d]/g, ""))
      )
      .slice(0, 8);
  }, [customers, customerSearch]);

  const matchedProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 12);
  }, [products, productSearch]);

  const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
  const feeNum = Math.max(0, Number(deliveryFee) || 0);
  const total = subtotal + feeNum;
  const estimatedPoints = Math.floor(subtotal * pointsPerQar);

  const handleAddCatalogProduct = (p: ManualOrderProductOption) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex((x) => x.productId === p.id);
      if (existingIdx >= 0) {
        return prev.map((x, idx) =>
          idx === existingIdx ? { ...x, quantity: x.quantity + 1 } : x
        );
      }
      return [
        ...prev,
        {
          productId: p.id,
          productName: p.name,
          price: p.price,
          quantity: 1,
          imageUrl: p.imageUrl || null,
        },
      ];
    });
  };

  const handleAddCustomItem = () => {
    const price = Number(customPrice);
    const qty = Math.max(1, Math.trunc(Number(customQty) || 1));
    if (!customTitle.trim() || !Number.isFinite(price) || price <= 0) return;
    setItems((prev) => [
      ...prev,
      {
        productId: null,
        productName: customTitle.trim(),
        price,
        quantity: qty,
      },
    ]);
    setCustomTitle("");
    setCustomPrice("");
    setCustomQty("1");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await createManualOrderAction({
      customerName,
      customerPhone,
      customerEmail,
      area,
      deliveryNotes,
      orderSource,
      items,
      deliveryFee: feeNum,
      creditPointsNow,
    });

    setSubmitting(false);
    if (!res.success) {
      setError(res.error || "Could not create order.");
      return;
    }

    setOpen(false);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setDeliveryNotes("");
    setItems([]);
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white text-xs font-bold shadow-lg transition-all cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add WhatsApp / Manual Order</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-neutral-100">
            {/* Header */}
            <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-950 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-[#8A1538]/20 text-[#ff4b77] border border-[#8A1538]/30">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Create WhatsApp / Walk-in Order with {programName}
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Log a WhatsApp or in-store purchase and credit points straight to the customer&apos;s wallet.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 text-xs">
              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-semibold">
                  {error}
                </div>
              )}

              {/* 1. Order Channel */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: "whatsapp", label: "WhatsApp Order" },
                    { value: "in_store", label: "In-Store Purchase" },
                    { value: "website_cod", label: "Manual COD" },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.value}
                    type="button"
                    onClick={() => setOrderSource(ch.value)}
                    className={`py-2.5 px-3 rounded-xl font-bold border transition-all cursor-pointer ${
                      orderSource === ch.value
                        ? "bg-[#8A1538]/20 border-[#8A1538] text-white"
                        : "bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white"
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {/* 2. Customer Search & Info */}
              <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-neutral-200 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#ff4b77]" />
                    Customer Details (Qatar Phone links points automatically)
                  </span>
                </div>

                {customers.length > 0 && (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Quick-pick existing customer by name or phone..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#8A1538]"
                      />
                    </div>
                    {customerSearch.trim() && matchedCustomers.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {matchedCustomers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setCustomerName(c.full_name);
                              setCustomerPhone(c.phone_display);
                              setCustomerEmail(c.email || "");
                              setCustomerSearch("");
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-[#8A1538]/25 border border-neutral-700 text-left text-[11px] cursor-pointer"
                          >
                            <span className="font-bold text-white">{c.full_name}</span>{" "}
                            <span className="text-neutral-400 font-mono">{c.phone_display}</span>{" "}
                            <span className="text-amber-400 font-bold">
                              ({c.points_balance.toLocaleString()} pts)
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-neutral-400 mb-1">Customer Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Ahmed Al-Thani"
                      className="w-full px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Qatar Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. 33626937 or +974..."
                      className="w-full px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Area / Location</label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Doha - Al Sadd"
                      className="w-full px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Product Search & Custom Item Adder */}
              <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-3">
                <span className="font-bold text-neutral-200 block">
                  Add Purchased Products (Search Catalog or Enter Custom Item)
                </span>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search your store products (e.g. iPhone, Honor, Samsung)..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#8A1538]"
                  />
                </div>

                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {matchedProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleAddCatalogProduct(p)}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left cursor-pointer"
                    >
                      <span className="truncate font-semibold text-neutral-200">{p.name}</span>
                      <span className="shrink-0 font-mono font-bold text-emerald-400">
                        + QAR {p.price.toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Custom item row */}
                <div className="pt-2 border-t border-neutral-800 grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Or custom item name (e.g. Walk-in Phone Purchase)"
                    className="sm:col-span-6 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    placeholder="Price (QAR)"
                    className="sm:col-span-3 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono"
                  />
                  <input
                    type="number"
                    min={1}
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    placeholder="Qty"
                    className="sm:col-span-1 px-2 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white font-mono text-center"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomItem}
                    className="sm:col-span-2 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>

                {/* Selected Items List */}
                {items.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-neutral-800">
                    {items.map((it, idx) => (
                      <div
                        key={`${it.productName}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-white block truncate">
                            {it.productName}
                          </span>
                          <span className="text-[11px] text-neutral-400 font-mono">
                            QAR {it.price.toLocaleString()} × {it.quantity} = QAR{" "}
                            {(it.price * it.quantity).toLocaleString()}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Totals, Notes & Credit Points Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div className="space-y-3">
                  <div>
                    <label className="block text-neutral-400 mb-1">Delivery Fee (QAR)</label>
                    <input
                      type="number"
                      min={0}
                      value={deliveryFee}
                      onChange={(e) => setDeliveryFee(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Notes (Optional)</label>
                    <input
                      type="text"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="e.g. Paid cash via WhatsApp driver / IMEI..."
                      className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-3">
                  <div className="flex items-center justify-between text-neutral-300">
                    <span>Product Subtotal</span>
                    <span className="font-mono font-bold text-white">
                      QAR {subtotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-neutral-300">
                    <span>Grand Total</span>
                    <span className="font-mono font-black text-base text-white">
                      QAR {total.toLocaleString()}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-amber-500/20 flex items-center justify-between">
                    <span className="font-bold text-amber-300 flex items-center gap-1.5">
                      <Coins className="w-4 h-4" />
                      {programName} Earned
                    </span>
                    <span className="font-mono font-black text-base text-amber-300">
                      +{estimatedPoints.toLocaleString()} pts
                    </span>
                  </div>

                  <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={creditPointsNow}
                      onChange={(e) => setCreditPointsNow(e.target.checked)}
                      className="w-4 h-4 accent-emerald-500 mt-0.5 cursor-pointer"
                    />
                    <span className="text-[11px] text-neutral-200 leading-snug">
                      <strong>Mark Delivered &amp; Credit Points Immediately</strong> (uncheck to save as Pending Delivery until driver confirms)
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    {submitting
                      ? "Saving Order..."
                      : creditPointsNow
                      ? `Save & Credit +${estimatedPoints.toLocaleString()} pts`
                      : "Save as Pending Delivery"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
