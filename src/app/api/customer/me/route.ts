import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCustomerSession } from "@/app/actions/loyalty";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, customer: null });
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("customers")
      .select(
        "id, phone_normalized, phone_display, full_name, email, is_registered, points_balance, pending_points, lifetime_earned, lifetime_redeemed"
      )
      .eq("id", session.customerId)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ authenticated: false, customer: null });
    }

    return NextResponse.json({ authenticated: true, customer: data });
  } catch {
    return NextResponse.json({ authenticated: false, customer: null });
  }
}
