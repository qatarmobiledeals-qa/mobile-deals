"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  approveOrderAndCreditPointsAction,
  rejectOrderPointsAction,
  reverseOrderPointsAction,
} from "@/app/actions/admin-loyalty";
import { OrderPointsStatus } from "@/types/database";
import { CheckCircle2, Coins, Loader2, RotateCcw, XCircle } from "lucide-react";

interface OrderPointsControlsProps {
  orderId: string;
  orderSubtotal: number;
  pointsEarned?: number;
  pointsStatus?: OrderPointsStatus;
  compact?: boolean;
}

export function OrderPointsControls({
  orderId,
  orderSubtotal,
  pointsEarned,
  pointsStatus = "none",
  compact = false,
}: OrderPointsControlsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<"approve" | "reject" | "reverse" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const displayPoints =
    Number(pointsEarned || 0) > 0 ? Number(pointsEarned) : Math.floor(Number(orderSubtotal || 0));

  const handleApprove = async () => {
    setBusy("approve");
    setError(null);
    const res = await approveOrderAndCreditPointsAction(orderId);
    setBusy(null);
    if (!res.success) {
      setError(res.error || "Failed to approve points.");
      return;
    }
    router.refresh();
  };

  const handleReject = async () => {
    if (!confirm("Reject points and mark this order as cancelled (0 points credited)?")) return;
    setBusy("reject");
    setError(null);
    const res = await rejectOrderPointsAction(orderId, true);
    setBusy(null);
    if (!res.success) {
      setError(res.error || "Failed to reject order.");
      return;
    }
    router.refresh();
  };

  const handleReverse = async () => {
    const reason = prompt(
      "Enter reason for reversing points (e.g. Order returned by customer):",
      "Order returned / cancelled"
    );
    if (reason === null) return;
    setBusy("reverse");
    setError(null);
    const res = await reverseOrderPointsAction(orderId, reason);
    setBusy(null);
    if (!res.success) {
      setError(res.error || "Failed to reverse points.");
      return;
    }
    router.refresh();
  };

  if (compact) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {pointsStatus === "approved" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
              <CheckCircle2 className="w-3 h-3" />
              +{displayPoints.toLocaleString()} pts Credited
            </span>
          ) : pointsStatus === "rejected" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[10px] font-bold">
              <XCircle className="w-3 h-3" />
              Rejected (0 pts)
            </span>
          ) : pointsStatus === "reversed" ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-300 text-[10px] font-bold">
              <RotateCcw className="w-3 h-3" />
              Reversed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
              <Coins className="w-3 h-3" />
              {displayPoints.toLocaleString()} pts Pending
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {pointsStatus !== "approved" && pointsStatus !== "reversed" && (
            <>
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleApprove}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                title="Confirm delivery & credit points to customer wallet"
              >
                {busy === "approve" ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                <span>Approve &amp; Credit</span>
              </button>
              {pointsStatus !== "rejected" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleReject}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
                  title="Reject delivery & award 0 points"
                >
                  {busy === "reject" ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <XCircle className="w-3 h-3" />
                  )}
                  <span>Reject</span>
                </button>
              )}
            </>
          )}

          {pointsStatus === "approved" && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleReverse}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-neutral-800 hover:bg-rose-500/20 text-neutral-400 hover:text-rose-300 border border-neutral-700 text-[10px] font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy === "reverse" ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <RotateCcw className="w-3 h-3" />
              )}
              <span>Reverse</span>
            </button>
          )}
        </div>

        {error && <p className="text-[10px] text-rose-400 font-semibold">{error}</p>}
      </div>
    );
  }

  return (
    <div className="p-5 rounded-3xl bg-neutral-900/90 border border-amber-500/25 shadow-xl space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Loyalty Points Delivery Approval</span>
              <span className="font-mono text-amber-400">
                ({displayPoints.toLocaleString()} pts)
              </span>
            </h3>
            <p className="text-xs text-neutral-400">
              {pointsStatus === "approved"
                ? "Delivery confirmed — points have been credited to the customer's wallet."
                : pointsStatus === "rejected"
                ? "Order rejected — 0 points awarded."
                : pointsStatus === "reversed"
                ? "Points were reversed back from the customer's wallet."
                : "Points stay pending until you confirm delivery and approve them below."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {pointsStatus !== "approved" && pointsStatus !== "reversed" && (
            <>
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleApprove}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                {busy === "approve" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Approve Delivered &amp; Credit +{displayPoints.toLocaleString()} pts</span>
              </button>
              {pointsStatus !== "rejected" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleReject}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {busy === "reject" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  <span>Reject Order</span>
                </button>
              )}
            </>
          )}

          {pointsStatus === "approved" && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleReverse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-rose-500/20 text-neutral-300 hover:text-rose-300 border border-neutral-700 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy === "reverse" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              <span>Reverse / Clawback Points</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="text-xs text-rose-400 font-semibold bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl">
          {error}
        </p>
      )}
    </div>
  );
}
