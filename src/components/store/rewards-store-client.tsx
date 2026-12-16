"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { redeemRewardProductAction } from "@/app/actions/loyalty";
import { formatWhatsAppNumber } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { PointsCoinIcon } from "@/components/ui/points-coin-icon";
import type {
  Customer,
  LoyaltyProgramSettings,
  RewardProduct,
} from "@/types/database";
import {
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";

interface RewardsStoreClientProps {
  rewards: RewardProduct[];
  loyaltySettings: LoyaltyProgramSettings;
  whatsappNumber: string;
}

export function RewardsStoreClient({
  rewards,
  loyaltySettings,
  whatsappNumber,
}: RewardsStoreClientProps) {
  const locale = useLocale();
  const isAr = locale === "ar";
  const t = useTranslations("rewards");

  const programName = isAr
    ? loyaltySettings.program_name_ar || loyaltySettings.program_name || "نقاط ديلز"
    : loyaltySettings.program_name || "DealPoints";

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loadingCustomer, setLoadingCustomer] = useState(true);

  const [filterMode, setFilterMode] = useState<"all" | "affordable">("all");
  const [sortMode, setSortMode] = useState<"low" | "high">("low");

  // Redeem modal state
  const [selectedReward, setSelectedReward] = useState<RewardProduct | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [area, setArea] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<{
    referenceNo: string;
    rewardTitle: string;
    pointsSpent: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/customer/me")
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.authenticated && data.customer) {
          setCustomer(data.customer as Customer);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCustomer(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedRewards = useMemo(() => {
    let list = [...rewards];
    if (filterMode === "affordable" && customer) {
      list = list.filter((r) => r.points_cost <= customer.points_balance && r.stock > 0);
    }
    list.sort((a, b) =>
      sortMode === "low" ? a.points_cost - b.points_cost : b.points_cost - a.points_cost
    );
    return list;
  }, [rewards, filterMode, sortMode, customer]);

  const termsText = isAr
    ? loyaltySettings.terms_ar || loyaltySettings.terms_en || ""
    : loyaltySettings.terms_en || "";
  const termsLines = termsText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const handleOpenRedeem = (rp: RewardProduct) => {
    setSelectedReward(rp);
    setDeliveryMethod("delivery");
    setArea("");
    setDeliveryNotes("");
    setRedeemError(null);
    setRedeemSuccess(null);
  };

  const handleConfirmRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReward) return;
    setRedeeming(true);
    setRedeemError(null);

    const res = await redeemRewardProductAction({
      rewardProductId: selectedReward.id,
      deliveryMethod,
      area,
      deliveryNotes,
      locale,
    });

    setRedeeming(false);
    if (!res.success) {
      setRedeemError(res.error || "Unable to complete redemption.");
      return;
    }

    if (customer && typeof res.newBalance === "number") {
      setCustomer({
        ...customer,
        points_balance: res.newBalance,
        lifetime_redeemed: customer.lifetime_redeemed + selectedReward.points_cost,
      });
    }

    setRedeemSuccess({
      referenceNo: res.referenceNo || "MD-RWD",
      rewardTitle: isAr && selectedReward.title_ar ? selectedReward.title_ar : selectedReward.title,
      pointsSpent: selectedReward.points_cost,
    });
  };

  const waClean = formatWhatsAppNumber(whatsappNumber);

  return (
    <div className="space-y-5">
      {/* 1. Standard Clean Retail Header & Balance Bar */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full bg-[#8A1538] inline-block" />
              <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
                {programName}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {t("pageSubtitle")}
            </p>
            <p className="text-xs text-neutral-500">
              {t("howItWorks", { rate: loyaltySettings.points_per_qar || 1 })}
            </p>
          </div>

          {/* Standard Balance Summary */}
          <div className="lg:min-w-[320px]">
            {loadingCustomer ? (
              <div className="flex items-center justify-center py-4 text-neutral-400 text-xs">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : customer ? (
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-neutral-700 truncate">
                    {customer.full_name}
                  </span>
                  <Link
                    href="/account"
                    className="font-semibold text-[#8A1538] hover:underline shrink-0"
                  >
                    {t("myAccount")}
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white rounded-lg p-3 border border-neutral-200">
                    <span className="text-[11px] font-medium text-neutral-500 block">
                      {t("availablePoints")}
                    </span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <PointsCoinIcon className="w-5 h-5" />
                      <span className="text-lg sm:text-xl font-bold text-neutral-900 font-mono">
                        {customer.points_balance.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-neutral-200">
                    <span className="text-[11px] font-medium text-neutral-500 block">
                      {t("pendingPoints")}
                    </span>
                    <span className="text-lg sm:text-xl font-bold text-neutral-700 font-mono block mt-1">
                      {customer.pending_points.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-stretch justify-between gap-3">
                <p className="text-xs text-neutral-600">
                  {t("signInToRedeem")}
                </p>
                <Link
                  href="/account"
                  className="inline-flex items-center justify-center py-2.5 px-5 rounded-lg bg-[#8A1538] hover:bg-[#6c102c] text-white font-semibold text-xs transition-colors shrink-0"
                >
                  {t("myAccount")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Standard Filter & Sort Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl border border-neutral-200">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterMode === "all"
                ? "bg-[#8A1538] text-white"
                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
            }`}
          >
            {t("filterAll")} ({rewards.length})
          </button>
          {customer && (
            <button
              type="button"
              onClick={() => setFilterMode("affordable")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filterMode === "affordable"
                  ? "bg-[#8A1538] text-white"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
              }`}
            >
              {t("filterAffordable")}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortMode("low")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              sortMode === "low"
                ? "border-[#8A1538] text-[#8A1538] bg-[#8A1538]/5"
                : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            {t("sortLowToHigh")}
          </button>
          <button
            type="button"
            onClick={() => setSortMode("high")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              sortMode === "high"
                ? "border-[#8A1538] text-[#8A1538] bg-[#8A1538]/5"
                : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            {t("sortHighToLow")}
          </button>
        </div>
      </div>

      {/* 3. Standard Clean Rewards Catalog Grid (Al Anees style) */}
      {displayedRewards.length === 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200 py-14 px-6 text-center space-y-1.5">
          <h2 className="text-sm sm:text-base font-bold text-neutral-900">
            {filterMode === "affordable" ? t("noAffordableTitle") : t("noRewardsTitle")}
          </h2>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            {filterMode === "affordable" ? t("noAffordableSubtitle") : t("noRewardsSubtitle")}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5">
            {displayedRewards.map((rp) => {
              const title = isAr && rp.title_ar ? rp.title_ar : rp.title;
              const desc = isAr && rp.description_ar ? rp.description_ar : rp.description;
              const outOfStock = rp.stock <= 0;
              const canAfford = customer ? customer.points_balance >= rp.points_cost : false;
              const missingPts = customer ? Math.max(0, rp.points_cost - customer.points_balance) : 0;

              return (
                <div
                  key={rp.id}
                  className="rounded-lg border border-neutral-200/90 hover:border-neutral-300 bg-white hover:shadow-xs transition-all p-3 sm:p-4 flex flex-col justify-between text-center"
                >
                  <div className="space-y-3">
                    <div className="relative aspect-square w-full bg-white overflow-hidden">
                      <Image
                        src={rp.image_url}
                        alt={title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                        className="object-contain p-2"
                      />
                      {outOfStock ? (
                        <span className="absolute top-1 end-1 px-2 py-0.5 rounded bg-neutral-900 text-white text-[10px] font-semibold">
                          {t("outOfStock")}
                        </span>
                      ) : rp.stock <= 5 ? (
                        <span className="absolute top-1 end-1 px-2 py-0.5 rounded bg-neutral-100 text-neutral-700 border border-neutral-200 text-[10px] font-medium">
                          {t("inStockCount", { count: rp.stock })}
                        </span>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-xs sm:text-[13px] font-semibold text-neutral-900 leading-snug line-clamp-2 min-h-[2.3rem]">
                        {title}
                      </h3>
                      {desc && (
                        <p className="text-[11px] text-neutral-500 line-clamp-1">{desc}</p>
                      )}
                    </div>

                    {/* Clean Standard Points Price (Al Anees gold coin style) */}
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <PointsCoinIcon className="w-4.5 h-4.5" />
                      <span className="font-mono font-bold text-sm text-neutral-900">
                        {rp.points_cost.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2">
                    {outOfStock ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 px-3 rounded-lg bg-neutral-100 text-neutral-400 text-xs font-semibold cursor-not-allowed"
                      >
                        {t("outOfStock")}
                      </button>
                    ) : !customer ? (
                      <Link
                        href="/account"
                        className="block w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-[#8A1538] text-white text-xs font-semibold transition-colors"
                      >
                        {t("redeemNow")}
                      </Link>
                    ) : canAfford ? (
                      <button
                        type="button"
                        onClick={() => handleOpenRedeem(rp)}
                        className="w-full py-2 px-3 rounded-lg bg-[#8A1538] hover:bg-[#6c102c] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {t("redeemNow")}
                      </button>
                    ) : (
                      <div className="w-full py-2 px-2 rounded-lg bg-neutral-100 text-neutral-600 text-[11px] font-medium">
                        {t("needMorePoints", { points: missingPts.toLocaleString() })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Standard Terms & Conditions Box */}
      {termsLines.length > 0 && (
        <div className="bg-white rounded-xl border border-neutral-200 p-5 sm:p-6 space-y-3">
          <h2 className="text-sm sm:text-base font-bold text-neutral-900 border-b border-neutral-100 pb-2.5">
            {t("termsTitle", { program: programName })}
          </h2>
          <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-600 leading-relaxed">
            {termsLines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 5. Redeem Confirmation Modal */}
      {selectedReward && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-md overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-bold text-neutral-900 text-sm sm:text-base">
                {t("redeemModalTitle")}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReward(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {redeemSuccess ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-neutral-900 text-base">
                    {t("redeemSuccessTitle")}
                  </h4>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {t("redeemSuccessDesc", { ref: redeemSuccess.referenceNo })}
                  </p>
                </div>
                <a
                  href={`https://wa.me/${waClean}?text=${encodeURIComponent(
                    `Hello Mobile Deals Qatar, I just redeemed "${redeemSuccess.rewardTitle}" for ${redeemSuccess.pointsSpent.toLocaleString()} ${programName} (Ref: #${redeemSuccess.referenceNo}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-[#25D366] hover:bg-[#1fb855] text-white font-semibold text-xs"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-white" />
                  <span>{t("sendOnWhatsApp")}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedReward(null)}
                  className="w-full py-2.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold text-xs cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmRedeem} className="p-5 space-y-4 text-xs">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-neutral-50 border border-neutral-200">
                  <div className="relative w-14 h-14 rounded bg-white border border-neutral-200 overflow-hidden shrink-0">
                    <Image
                      src={selectedReward.image_url}
                      alt={selectedReward.title}
                      fill
                      sizes="56px"
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-neutral-900 truncate">
                      {isAr && selectedReward.title_ar ? selectedReward.title_ar : selectedReward.title}
                    </p>
                    <p className="text-neutral-700 font-mono font-bold mt-0.5">
                      {selectedReward.points_cost.toLocaleString()} {t("pointsUnit")}
                    </p>
                  </div>
                </div>

                {redeemError && (
                  <p className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                    {redeemError}
                  </p>
                )}

                <div className="space-y-2">
                  <label className="font-semibold text-neutral-800 block">
                    {t("deliveryMethod")}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("delivery")}
                      className={`py-2.5 px-3 rounded-lg border font-semibold cursor-pointer ${
                        deliveryMethod === "delivery"
                          ? "border-[#8A1538] bg-[#8A1538]/5 text-[#8A1538]"
                          : "border-neutral-200 text-neutral-600"
                      }`}
                    >
                      {t("homeDelivery")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("pickup")}
                      className={`py-2.5 px-3 rounded-lg border font-semibold cursor-pointer ${
                        deliveryMethod === "pickup"
                          ? "border-[#8A1538] bg-[#8A1538]/5 text-[#8A1538]"
                          : "border-neutral-200 text-neutral-600"
                      }`}
                    >
                      {t("shopPickup")}
                    </button>
                  </div>
                </div>

                {deliveryMethod === "delivery" && (
                  <div className="space-y-1">
                    <label className="font-semibold text-neutral-800 block">
                      {t("deliveryArea")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder={t("deliveryAreaPlaceholder")}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-neutral-300 text-neutral-900 focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-neutral-800 block">
                    {t("deliveryNotes")}
                  </label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder={t("deliveryNotesPlaceholder")}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-neutral-300 text-neutral-900 focus:outline-none focus:border-[#8A1538]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={redeeming}
                  className="w-full py-2.5 rounded-lg bg-[#8A1538] hover:bg-[#6c102c] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {redeeming && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {redeeming
                      ? t("redeeming")
                      : t("confirmRedemption", {
                          points: selectedReward.points_cost.toLocaleString(),
                        })}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
