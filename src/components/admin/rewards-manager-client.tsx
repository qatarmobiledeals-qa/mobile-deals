"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  createRewardProductAction,
  deleteRewardProductAction,
  updateRedemptionStatusAction,
  updateRewardProductAction,
} from "@/app/actions/admin-loyalty";
import { ImageUploader } from "@/components/admin/image-uploader";
import { formatWhatsAppNumber } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import {
  RedemptionStatus,
  RewardProduct,
  RewardRedemption,
} from "@/types/database";
import {
  CheckCircle2,
  Coins,
  Edit2,
  Eye,
  EyeOff,
  Gift,
  Link2,
  Loader2,
  Package,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

export interface ExistingProductPickOption {
  id: string;
  name: string;
  name_ar: string | null;
  price: number;
  image_url: string;
}

interface RewardsManagerClientProps {
  rewardProducts: RewardProduct[];
  redemptions: RewardRedemption[];
  catalogProducts: ExistingProductPickOption[];
  programName: string;
}

export function RewardsManagerClient({
  rewardProducts,
  redemptions,
  catalogProducts,
  programName,
}: RewardsManagerClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"catalog" | "redemptions">("catalog");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<RewardProduct | null>(null);
  const [sourceMode, setSourceMode] = useState<"existing" | "new">("existing");
  const [productSearch, setProductSearch] = useState("");

  // Form fields
  const [linkedProductId, setLinkedProductId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [pointsCost, setPointsCost] = useState("10000");
  const [stock, setStock] = useState("10");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return catalogProducts.slice(0, 12);
    return catalogProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.name_ar || "").toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [catalogProducts, productSearch]);

  const pendingRedemptionsCount = redemptions.filter((r) => r.status === "pending").length;

  const openCreateModal = (mode: "existing" | "new") => {
    setEditingReward(null);
    setSourceMode(mode);
    setProductSearch("");
    setLinkedProductId(null);
    setTitle("");
    setTitleAr("");
    setDescription("");
    setDescriptionAr("");
    setImageUrl("");
    setPointsCost("10000");
    setStock("10");
    setDisplayOrder("0");
    setIsActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (rp: RewardProduct) => {
    setEditingReward(rp);
    setSourceMode(rp.linked_product_id ? "existing" : "new");
    setProductSearch("");
    setLinkedProductId(rp.linked_product_id);
    setTitle(rp.title);
    setTitleAr(rp.title_ar || "");
    setDescription(rp.description || "");
    setDescriptionAr(rp.description_ar || "");
    setImageUrl(rp.image_url);
    setPointsCost(String(rp.points_cost));
    setStock(String(rp.stock));
    setDisplayOrder(String(rp.display_order || 0));
    setIsActive(rp.is_active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSelectCatalogProduct = (p: ExistingProductPickOption) => {
    setLinkedProductId(p.id);
    setTitle(p.name);
    setTitleAr(p.name_ar || "");
    setImageUrl(p.image_url);
    // Suggest a sensible default points value (e.g. price * 100 or 10,000 min) — editable anytime!
    if (!editingReward && p.price > 0) {
      setPointsCost(String(Math.max(1000, Math.round(p.price * 100))));
    }
  };

  const handleSaveReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const payload = {
      linked_product_id: sourceMode === "existing" ? linkedProductId : null,
      title,
      title_ar: titleAr || null,
      description: description || null,
      description_ar: descriptionAr || null,
      image_url: imageUrl,
      points_cost: Number(pointsCost),
      stock: Number(stock),
      display_order: Number(displayOrder) || 0,
      is_active: isActive,
    };

    const res = editingReward
      ? await updateRewardProductAction(editingReward.id, payload)
      : await createRewardProductAction(payload);

    setSaving(false);
    if (!res.success) {
      setFormError(res.error || "Failed to save reward product.");
      return;
    }

    setModalOpen(false);
    router.refresh();
  };

  const handleToggleActive = async (rp: RewardProduct) => {
    setBusyId(rp.id);
    await updateRewardProductAction(rp.id, { is_active: !rp.is_active });
    setBusyId(null);
    router.refresh();
  };

  const handleDeleteReward = async (rp: RewardProduct) => {
    if (!confirm(`Delete reward product "${rp.title}"?`)) return;
    setBusyId(rp.id);
    await deleteRewardProductAction(rp.id);
    setBusyId(null);
    router.refresh();
  };

  const handleRedemptionStatus = async (redemptionId: string, status: RedemptionStatus) => {
    if (
      status === "rejected" &&
      !confirm("Reject this redemption? The customer's spent points will be refunded automatically.")
    ) {
      return;
    }
    setBusyId(redemptionId);
    const res = await updateRedemptionStatusAction({ redemptionId, status });
    setBusyId(null);
    if (!res.success) {
      alert(res.error || "Failed to update redemption.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Top Tabs & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "catalog"
                ? "bg-[#8A1538] text-white shadow-md"
                : "bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white"
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>Reward Products ({rewardProducts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("redemptions")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === "redemptions"
                ? "bg-[#8A1538] text-white shadow-md"
                : "bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Redemption Requests ({redemptions.length})</span>
            {pendingRedemptionsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-neutral-950 text-[10px] font-black">
                {pendingRedemptionsCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => openCreateModal("existing")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Pick Existing Store Product</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModal("new")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload New Reward</span>
          </button>
        </div>
      </div>

      {/* TAB 1: REWARD PRODUCTS CATALOG */}
      {activeTab === "catalog" && (
        <>
          {rewardProducts.length === 0 ? (
            <div className="text-center py-16 px-4 bg-neutral-900/90 rounded-3xl border border-neutral-800">
              <Gift className="w-12 h-12 mx-auto text-neutral-600 mb-3" />
              <h3 className="text-base font-bold text-white">No reward products added yet</h3>
              <p className="text-xs text-neutral-400 max-w-md mx-auto mt-1 mb-5">
                Pick any existing product from your catalog (like cables, adapters, earbuds) OR upload a brand-new gift item for customers to redeem using their {programName}.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => openCreateModal("existing")}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                >
                  Search &amp; Pick from Store Catalog
                </button>
                <button
                  type="button"
                  onClick={() => openCreateModal("new")}
                  className="px-4 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white text-xs font-bold cursor-pointer"
                >
                  Upload New Standalone Reward
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {rewardProducts.map((rp) => (
                <div
                  key={rp.id}
                  className={`bg-neutral-900/90 border rounded-3xl overflow-hidden flex flex-col justify-between transition-all ${
                    rp.is_active ? "border-neutral-800" : "border-neutral-800/50 opacity-60"
                  }`}
                >
                  <div>
                    <div className="relative h-44 bg-white p-4">
                      <Image
                        src={rp.image_url}
                        alt={rp.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 25vw"
                        className="object-contain p-3"
                      />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
                        {rp.linked_product_id ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-950/90 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                            <Link2 className="w-2.5 h-2.5" />
                            Catalog Item
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-900/90 text-neutral-200 border border-neutral-700 text-[10px] font-bold">
                            <Gift className="w-2.5 h-2.5" />
                            Custom Gift
                          </span>
                        )}
                      </div>
                      <span
                        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rp.stock > 0
                            ? "bg-emerald-950/90 text-emerald-300 border border-emerald-500/30"
                            : "bg-rose-950/90 text-rose-300 border border-rose-500/30"
                        }`}
                      >
                        Stock: {rp.stock}
                      </span>
                    </div>

                    <div className="p-4 space-y-2">
                      <h3 className="font-bold text-white text-sm line-clamp-2 leading-snug">
                        {rp.title}
                      </h3>
                      {rp.title_ar && (
                        <p className="text-[11px] text-neutral-400 text-right line-clamp-1" dir="rtl">
                          {rp.title_ar}
                        </p>
                      )}
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-black text-xs">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{rp.points_cost.toLocaleString()} pts</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-neutral-800/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={busyId === rp.id}
                      onClick={() => handleToggleActive(rp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-bold cursor-pointer"
                    >
                      {rp.is_active ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-neutral-500" />}
                      <span>{rp.is_active ? "Active" : "Hidden"}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(rp)}
                        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer"
                        title="Edit reward"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rp.id}
                        onClick={() => handleDeleteReward(rp)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                        title="Delete reward"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: REDEMPTION REQUESTS QUEUE */}
      {activeTab === "redemptions" && (
        <div className="bg-neutral-900/90 rounded-3xl border border-neutral-800 shadow-xl overflow-hidden">
          {redemptions.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Package className="w-12 h-12 mx-auto text-neutral-600 mb-3" />
              <h3 className="text-base font-bold text-white">No redemption requests yet</h3>
              <p className="text-xs text-neutral-500 mt-1">
                When customers redeem their {programName} on the Rewards page, their requests appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/60 text-neutral-400 uppercase font-bold text-[10px]">
                    <th className="py-3.5 px-4">Ref &amp; Date</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Reward &amp; Points</th>
                    <th className="py-3.5 px-4">Delivery</th>
                    <th className="py-3.5 px-4">Status &amp; Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
                  {redemptions.map((r) => {
                    const waPhone = formatWhatsAppNumber(r.customer_phone);
                    return (
                      <tr key={r.id} className="hover:bg-neutral-800/30">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#ff4b77] block">
                            {r.reference_no}
                          </span>
                          <span className="text-[11px] text-neutral-500">
                            {new Date(r.created_at).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-white block">{r.customer_name}</span>
                          <span className="font-mono text-[11px] text-neutral-400">
                            {r.customer_phone}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-white block">{r.reward_title}</span>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-mono text-[11px] font-bold">
                            <Coins className="w-3 h-3" />
                            {r.points_spent.toLocaleString()} pts
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="capitalize font-semibold text-neutral-200 block">
                            {r.delivery_method === "pickup" ? "Duhail Shop Pickup" : "Qatar Delivery"}
                          </span>
                          {r.area && <span className="text-[11px] text-neutral-400 block">{r.area}</span>}
                          {r.delivery_notes && (
                            <span className="text-[10px] text-neutral-500 block">{r.delivery_notes}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                r.status === "delivered"
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                  : r.status === "approved"
                                  ? "bg-blue-500/15 border-blue-500/30 text-blue-300"
                                  : r.status === "rejected"
                                  ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                                  : "bg-amber-500/15 border-amber-500/30 text-amber-300"
                              }`}
                            >
                              {r.status}
                            </span>

                            {r.status === "pending" && (
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => handleRedemptionStatus(r.id, "approved")}
                                className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {(r.status === "pending" || r.status === "approved") && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyId === r.id}
                                  onClick={() => handleRedemptionStatus(r.id, "delivered")}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  Mark Delivered
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === r.id}
                                  onClick={() => handleRedemptionStatus(r.id, "rejected")}
                                  className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <XCircle className="w-3 h-3" />
                                  Reject &amp; Refund
                                </button>
                              </>
                            )}

                            <a
                              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                `Hello ${r.customer_name} 👋 Regarding your ${programName} reward redemption #${r.reference_no} (${r.reward_title}):`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
                              title="Message on WhatsApp"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                            </a>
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
      )}

      {/* ADD / EDIT REWARD PRODUCT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-neutral-100">
            <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-950 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-white">
                {editingReward ? "Edit Reward Product" : `Add ${programName} Reward Product`}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReward} className="p-6 overflow-y-auto space-y-5 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-semibold">
                  {formError}
                </div>
              )}

              {/* Source Mode Switcher: Existing Store Product vs New Upload */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSourceMode("existing")}
                  className={`py-2.5 px-3 rounded-xl font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    sourceMode === "existing"
                      ? "bg-amber-500/15 border-amber-500/50 text-amber-300"
                      : "bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white"
                  }`}
                >
                  <Search className="w-4 h-4" />
                  <span>Choose &amp; Search Existing Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode("new");
                    setLinkedProductId(null);
                  }}
                  className={`py-2.5 px-3 rounded-xl font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    sourceMode === "new"
                      ? "bg-[#8A1538]/25 border-[#8A1538] text-white"
                      : "bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white"
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Standalone Reward</span>
                </button>
              </div>

              {/* Searchable Existing Catalog Picker */}
              {sourceMode === "existing" && (
                <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search your existing store products (e.g. Anker, Samsung Adapter, Earbuds)..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredCatalog.map((p) => {
                      const selected = linkedProductId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectCatalogProduct(p)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? "bg-amber-500/15 border-amber-500 text-white"
                              : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-600"
                          }`}
                        >
                          <div className="relative w-10 h-10 rounded-lg bg-white overflow-hidden shrink-0">
                            <Image
                              src={p.image_url}
                              alt={p.name}
                              fill
                              sizes="40px"
                              className="object-contain p-1"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-[11px] block truncate">{p.name}</span>
                            <span className="text-[10px] text-neutral-400 font-mono">
                              Retail: QAR {p.price.toLocaleString()}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Image Uploader (auto-filled when picking existing product, or upload fresh!) */}
              <ImageUploader
                value={imageUrl}
                onChange={(url) => setImageUrl(url)}
                folder="mobile-deals/rewards"
                label="Reward Product Image *"
              />

              {/* Titles EN & AR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-300 mb-1">Reward Title (English) *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Samsung 25W USB-C Power Adapter"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white focus:outline-none focus:border-[#8A1538]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-300 mb-1 text-right">اسم المكافأة (بالعربية)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    placeholder="مثال: شاحن سامسونج 25 واط"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-right focus:outline-none focus:border-[#8A1538]"
                  />
                </div>
              </div>

              {/* Points Required, Stock, Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-amber-300 mb-1">
                    {programName} Required *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={pointsCost}
                    onChange={(e) => setPointsCost(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-amber-500/40 text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-300 mb-1">Reward Stock *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-300 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538]"
                  />
                </div>
              </div>

              {/* Optional Descriptions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-400 mb-1">Short Description (EN, Optional)</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Original sealed retail pack"
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-400 mb-1 text-right">وصف قصير (بالعربية، اختياري)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={descriptionAr}
                    onChange={(e) => setDescriptionAr(e.target.value)}
                    placeholder="مثال: منتج أصلي مختوم"
                    className="w-full px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-right"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#8A1538] cursor-pointer"
                />
                <span className="font-bold text-neutral-200">
                  Visible on storefront Rewards page
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white font-bold shadow-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{saving ? "Saving..." : editingReward ? "Save Changes" : "Add Reward Product"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
