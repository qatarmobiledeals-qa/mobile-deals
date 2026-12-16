import React from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/data";
import { DEFAULT_LOYALTY_SETTINGS } from "@/lib/loyalty";
import {
  ExistingProductPickOption,
  RewardsManagerClient,
} from "@/components/admin/rewards-manager-client";
import { RewardProduct, RewardRedemption } from "@/types/database";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminRewardsPage() {
  const supabase = createAdminClient();
  const [rewardsRes, redemptionsRes, productsRes, settings] = await Promise.all([
    supabase
      .from("reward_products")
      .select("*")
      .order("display_order", { ascending: true })
      .order("points_cost", { ascending: true }),
    supabase
      .from("reward_redemptions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150),
    supabase
      .from("products")
      .select("id, name, name_ar, price, product_images(image_url, is_primary)")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(300),
    getSiteSettings(),
  ]);

  const migrationMissing = Boolean(rewardsRes.error);
  const loyaltyCfg = settings.loyalty_program || DEFAULT_LOYALTY_SETTINGS;

  const catalogProducts: ExistingProductPickOption[] = (productsRes.data || [])
    .map((p) => {
      const imgs =
        (p.product_images as Array<{ image_url: string; is_primary: boolean }> | null) || [];
      const primary = imgs.find((i) => i.is_primary) || imgs[0];
      return {
        id: p.id,
        name: p.name,
        name_ar: p.name_ar || null,
        price: Number(p.price || 0),
        image_url: primary?.image_url || "/images/placeholder.svg",
      };
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {loyaltyCfg.program_name} Rewards Store &amp; Redemptions
        </h1>
        <p className="text-xs sm:text-sm text-neutral-400 font-medium">
          Add reward items by picking from your existing catalog OR uploading standalone gifts, and manage customer point redemptions.
        </p>
      </div>

      {migrationMissing ? (
        <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-amber-300 text-sm">
              Database Migration Required for Rewards Store
            </p>
            <p>
              Run <code className="font-mono bg-black/40 px-1.5 py-0.5 rounded">supabase/migrations/20261216_loyalty_points_system.sql</code> in your Supabase SQL Editor, then refresh this page.
            </p>
          </div>
        </div>
      ) : (
        <RewardsManagerClient
          rewardProducts={(rewardsRes.data as RewardProduct[]) || []}
          redemptions={(redemptionsRes.data as RewardRedemption[]) || []}
          catalogProducts={catalogProducts}
          programName={loyaltyCfg.program_name}
        />
      )}
    </div>
  );
}
