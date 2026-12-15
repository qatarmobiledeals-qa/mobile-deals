import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { PRODUCT_LIST_SELECT } from "@/lib/data";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  try {
    const rawIds = request.nextUrl.searchParams.get("ids") || "";
    const ids = Array.from(
      new Set(
        rawIds
          .split(",")
          .map((s) => s.trim())
          .filter((s) => UUID_REGEX.test(s))
      )
    ).slice(0, 30);

    if (ids.length === 0) {
      return NextResponse.json({ products: [] });
    }

    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_LIST_SELECT)
      .in("id", ids)
      .eq("is_active", true);

    if (error) {
      return NextResponse.json({ products: [] }, { status: 200 });
    }

    return NextResponse.json({ products: data || [] });
  } catch {
    return NextResponse.json({ products: [] }, { status: 200 });
  }
}
