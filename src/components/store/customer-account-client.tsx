"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  loginCustomerAction,
  logoutCustomerAction,
  registerCustomerAction,
} from "@/app/actions/loyalty";
import { formatWhatsAppNumber } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { PointsCoinIcon } from "@/components/ui/points-coin-icon";
import type {
  Customer,
  LoyaltyProgramSettings,
  Order,
  PointsTransaction,
  RewardRedemption,
} from "@/types/database";
import { Loader2, LogOut } from "lucide-react";

interface CustomerAccountClientProps {
  initialAuthenticated: boolean;
  initialCustomer: Customer | null;
  initialOrders: Order[];
  initialTransactions: PointsTransaction[];
  initialRedemptions: RewardRedemption[];
  loyaltySettings: LoyaltyProgramSettings;
  whatsappNumber: string;
}

export function CustomerAccountClient({
  initialAuthenticated,
  initialCustomer,
  initialOrders,
  initialTransactions,
  initialRedemptions,
  loyaltySettings,
  whatsappNumber,
}: CustomerAccountClientProps) {
  const locale = useLocale();
  const isAr = locale === "ar";
  const router = useRouter();
  const t = useTranslations("account");
  const tRewards = useTranslations("rewards");

  const programName = isAr
    ? loyaltySettings.program_name_ar || loyaltySettings.program_name || "نقاط ديلز"
    : loyaltySettings.program_name || "DealPoints";

  const [authTab, setAuthTab] = useState<"signin" | "register">("signin");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [portalTab, setPortalTab] = useState<"orders" | "history" | "redemptions">("orders");

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await loginCustomerAction({ phone, password, locale });
    setBusy(false);
    if (!res.success) {
      setError(res.error || "Sign in failed.");
      if (res.needsRegistration) {
        setAuthTab("register");
      }
      return;
    }
    router.refresh();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await registerCustomerAction({
      fullName,
      phone,
      email,
      password,
      locale,
    });
    setBusy(false);
    if (!res.success) {
      setError(res.error || "Registration failed.");
      return;
    }
    router.refresh();
  };

  const handleLogout = async () => {
    await logoutCustomerAction();
    router.refresh();
  };

  const waClean = formatWhatsAppNumber(whatsappNumber);

  // ── NOT LOGGED IN: STANDARD CLEAN LOGIN / REGISTER CARD ──
  if (!initialAuthenticated || !initialCustomer) {
    return (
      <div className="max-w-md mx-auto py-4 sm:py-8">
        <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
          <div className="px-6 pt-6 pb-5 border-b border-neutral-100 text-center space-y-2.5">
            <div className="flex justify-center">
              <Image
                src="/Logo-mobile-deals.png"
                alt="Mobile Deals Qatar"
                width={145}
                height={52}
                priority
                className="h-10 w-auto object-contain"
              />
            </div>
            <h1 className="text-lg font-bold text-neutral-900">
              {authTab === "signin"
                ? t("welcomeBack")
                : t("joinRewards", { program: programName })}
            </h1>
            <p className="text-xs text-neutral-500 leading-relaxed">
              {t("phoneNotice")}
            </p>
          </div>

          <div className="p-6 space-y-5">
            {/* Standard Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-neutral-100">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signin");
                  setError(null);
                }}
                className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  authTab === "signin"
                    ? "bg-white text-neutral-900 shadow-2xs"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {t("signInTab")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setError(null);
                }}
                className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  authTab === "register"
                    ? "bg-white text-neutral-900 shadow-2xs"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {t("createAccountTab")}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form
              onSubmit={authTab === "signin" ? handleSignIn : handleRegister}
              className="space-y-3.5 text-xs"
            >
              {authTab === "register" && (
                <div className="space-y-1">
                  <label className="font-semibold text-neutral-800 block">{t("fullName")} *</label>
                  <input
                    type="text"
                    name="full_name"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t("fullNamePlaceholder")}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-neutral-300 text-neutral-900 focus:outline-none focus:border-[#8A1538]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-neutral-800 block">{t("mobileNumber")} *</label>
                <input
                  type="tel"
                  name="qatar_mobile"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("mobilePlaceholder")}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-neutral-300 text-neutral-900 font-mono focus:outline-none focus:border-[#8A1538]"
                />
              </div>

              {authTab === "register" && (
                <div className="space-y-1">
                  <label className="font-semibold text-neutral-800 block">{t("emailOptional")}</label>
                  <input
                    type="email"
                    name="customer_email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("emailPlaceholder")}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-neutral-300 text-neutral-900 focus:outline-none focus:border-[#8A1538]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-neutral-800 block">{t("pinLabel")} *</label>
                <input
                  type="password"
                  name="customer_pin"
                  autoComplete={authTab === "signin" ? "current-password" : "new-password"}
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("pinPlaceholder")}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-neutral-300 text-neutral-900 focus:outline-none focus:border-[#8A1538]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-lg bg-[#8A1538] hover:bg-[#6c102c] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {authTab === "signin" ? t("signInBtn") : t("createAccountBtn")}
                </span>
              </button>
            </form>

            <div className="pt-3 border-t border-neutral-100 text-center space-y-2">
              <p className="text-[11px] text-neutral-500">{t("forgotPinHelp")}</p>
              <a
                href={`https://wa.me/${waClean}?text=${encodeURIComponent(
                  `Hello Mobile Deals Qatar, please help me reset my ${programName} account PIN.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                <span>WhatsApp Support</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── LOGGED IN: STANDARD CLEAN ACCOUNT & POINTS DASHBOARD ──
  return (
    <div className="space-y-5">
      {/* Account Summary Header */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-xs font-semibold text-[#8A1538] block">
              {programName}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-900">
              {initialCustomer.full_name}
            </h1>
            <p className="text-xs text-neutral-500 font-mono" dir="ltr">
              {initialCustomer.phone_display}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/rewards"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#8A1538] hover:bg-[#6c102c] text-white font-semibold text-xs transition-colors"
            >
              {t("browseRewards")}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-neutral-50 text-neutral-700 text-xs font-semibold border border-neutral-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t("signOut")}</span>
            </button>
          </div>
        </div>

        {/* 3 Standard Metric Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200">
            <span className="text-xs font-medium text-neutral-500 block">
              {tRewards("availablePoints")}
            </span>
            <div className="flex items-center gap-2 mt-1">
              <PointsCoinIcon className="w-6 h-6" />
              <span className="text-2xl font-bold text-neutral-900 font-mono">
                {initialCustomer.points_balance.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200">
            <span className="text-xs font-medium text-neutral-500 block">
              {tRewards("pendingPoints")}
            </span>
            <p className="text-2xl font-bold text-neutral-800 font-mono mt-1">
              {initialCustomer.pending_points.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200">
            <span className="text-xs font-medium text-neutral-500 block">
              {tRewards("lifetimeEarned")}
            </span>
            <p className="text-2xl font-bold text-emerald-700 font-mono mt-1">
              {initialCustomer.lifetime_earned.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Standard Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto">
        {(
          [
            { key: "orders", label: `${t("ordersTab")} (${initialOrders.length})` },
            { key: "history", label: `${t("historyTab")} (${initialTransactions.length})` },
            { key: "redemptions", label: `${t("redemptionsTab")} (${initialRedemptions.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setPortalTab(tab.key)}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors shrink-0 cursor-pointer ${
              portalTab === tab.key
                ? "border-[#8A1538] text-[#8A1538]"
                : "border-transparent text-neutral-500 hover:text-neutral-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5">
        {portalTab === "orders" && (
          <>
            {initialOrders.length === 0 ? (
              <p className="text-center text-xs text-neutral-500 py-10">{t("noOrders")}</p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {initialOrders.map((o) => {
                  const sourceLabel =
                    o.order_source === "whatsapp"
                      ? t("orderSourceWhatsapp")
                      : o.order_source === "in_store"
                      ? t("orderSourceStore")
                      : t("orderSourceWebsite");
                  const ptsBadge =
                    o.points_status === "approved"
                      ? { label: t("pointsApproved"), cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
                      : o.points_status === "rejected"
                      ? { label: t("pointsRejected"), cls: "bg-rose-50 text-rose-700 border-rose-200" }
                      : o.points_status === "reversed"
                      ? { label: t("pointsReversed"), cls: "bg-orange-50 text-orange-700 border-orange-200" }
                      : { label: t("pointsPending"), cls: "bg-amber-50 text-amber-800 border-amber-200" };

                  return (
                    <div
                      key={o.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-neutral-900">
                            {o.order_reference}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 text-[10px] font-medium">
                            {sourceLabel}
                          </span>
                          <span className="text-[11px] text-neutral-500">
                            {new Date(o.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-neutral-600">
                          {o.order_items?.map((i) => `${i.product_name} ×${i.quantity}`).join(", ") || o.area}
                        </p>
                      </div>

                      <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 shrink-0">
                        <span className="font-mono font-bold text-sm text-neutral-900">
                          QAR {Number(o.total).toLocaleString()}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold ${ptsBadge.cls}`}
                        >
                          {Number(o.points_earned || 0).toLocaleString()} {tRewards("pointsUnit")} • {ptsBadge.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {portalTab === "history" && (
          <>
            {initialTransactions.length === 0 ? (
              <p className="text-center text-xs text-neutral-500 py-10">{t("noHistory")}</p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {initialTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-neutral-900">{tx.note || tx.type}</p>
                      <p className="text-[11px] text-neutral-500">
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-bold text-sm shrink-0 ${
                        tx.points_delta >= 0 ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {tx.points_delta >= 0 ? "+" : ""}
                      {tx.points_delta.toLocaleString()} {tRewards("pointsUnit")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {portalTab === "redemptions" && (
          <>
            {initialRedemptions.length === 0 ? (
              <p className="text-center text-xs text-neutral-500 py-10">{t("noRedemptions")}</p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {initialRedemptions.map((r) => {
                  const statusLabel =
                    r.status === "delivered"
                      ? t("statusDelivered")
                      : r.status === "approved"
                      ? t("statusApproved")
                      : r.status === "rejected"
                      ? t("statusRejected")
                      : t("statusPending");

                  return (
                    <div
                      key={r.id}
                      className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-neutral-900">{r.reward_title}</p>
                        <p className="text-[11px] text-neutral-500 font-mono">
                          #{r.reference_no} • {new Date(r.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-neutral-700">
                          -{r.points_spent.toLocaleString()} {tRewards("pointsUnit")}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-800 text-[10px] font-semibold">
                          {statusLabel}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
