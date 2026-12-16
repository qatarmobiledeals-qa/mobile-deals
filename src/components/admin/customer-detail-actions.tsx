"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  adjustCustomerPointsAction,
  resetCustomerPinAction,
} from "@/app/actions/admin-loyalty";
import { CheckCircle2, Coins, KeyRound, Loader2 } from "lucide-react";

interface CustomerDetailActionsProps {
  customerId: string;
  programName: string;
}

export function CustomerDetailActions({
  customerId,
  programName,
}: CustomerDetailActionsProps) {
  const router = useRouter();

  // Points adjustment state
  const [delta, setDelta] = useState("");
  const [note, setNote] = useState("");
  const [adjBusy, setAdjBusy] = useState(false);
  const [adjMsg, setAdjMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // PIN reset state
  const [newPin, setNewPin] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjBusy(true);
    setAdjMsg(null);
    const res = await adjustCustomerPointsAction({
      customerId,
      delta: Number(delta),
      note,
    });
    setAdjBusy(false);
    if (!res.success) {
      setAdjMsg({ type: "err", text: res.error || "Failed to adjust points." });
      return;
    }
    setAdjMsg({
      type: "ok",
      text: `Updated! New balance: ${res.newBalance?.toLocaleString()} pts.`,
    });
    setDelta("");
    setNote("");
    router.refresh();
  };

  const handleResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinBusy(true);
    setPinMsg(null);
    const res = await resetCustomerPinAction({
      customerId,
      newPassword: newPin,
    });
    setPinBusy(false);
    if (!res.success) {
      setPinMsg({ type: "err", text: res.error || "Failed to update PIN." });
      return;
    }
    setPinMsg({
      type: "ok",
      text: "Customer PIN updated! Share it securely with the customer.",
    });
    setNewPin("");
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Manual Points Adjuster */}
      <form
        onSubmit={handleAdjust}
        className="p-5 rounded-3xl bg-neutral-900/90 border border-neutral-800 space-y-3 text-xs"
      >
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <Coins className="w-4 h-4 text-amber-400" />
          <span>Manual {programName} Adjustment</span>
        </div>
        <p className="text-neutral-400 text-[11px]">
          Enter a positive number (e.g. <code className="text-emerald-400">500</code>) to award bonus points, or a negative number (e.g. <code className="text-rose-400">-200</code>) to deduct.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            placeholder="+500 or -200"
            className="px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538]"
          />
          <input
            type="text"
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason (e.g. VIP Bonus / Offline order)"
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white focus:outline-none focus:border-[#8A1538]"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="submit"
            disabled={adjBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {adjBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>Apply Adjustment</span>
          </button>

          {adjMsg && (
            <span className={adjMsg.type === "ok" ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
              {adjMsg.text}
            </span>
          )}
        </div>
      </form>

      {/* Set / Reset Customer Login PIN */}
      <form
        onSubmit={handleResetPin}
        className="p-5 rounded-3xl bg-neutral-900/90 border border-neutral-800 space-y-3 text-xs"
      >
        <div className="flex items-center gap-2 font-bold text-white text-sm">
          <KeyRound className="w-4 h-4 text-[#ff4b77]" />
          <span>Set / Reset Customer Login PIN</span>
        </div>
        <p className="text-neutral-400 text-[11px]">
          Help a WhatsApp customer log in to view their points right away, or reset a forgotten PIN.
        </p>

        <div className="flex items-center gap-2.5">
          <input
            type="text"
            required
            minLength={4}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder="New PIN / Password (min 4 chars)"
            className="flex-1 px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white font-mono focus:outline-none focus:border-[#8A1538]"
          />
          <button
            type="submit"
            disabled={pinBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8A1538] hover:bg-[#6c102c] text-white font-bold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            {pinBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
            <span>Save PIN</span>
          </button>
        </div>

        {pinMsg && (
          <p className={pinMsg.type === "ok" ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
            {pinMsg.text}
          </p>
        )}
      </form>
    </div>
  );
}
