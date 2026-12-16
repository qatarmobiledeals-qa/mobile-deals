"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminSession } from "./auth";
import { getSiteSettings } from "@/lib/data";
import {
  calculateOrderPoints,
  DEFAULT_LOYALTY_SETTINGS,
  formatQatarPhoneDisplay,
  hashCustomerPassword,
  normalizeQatarPhone,
} from "@/lib/loyalty";
import type { OrderSource, RedemptionStatus } from "@/types/database";

function revalidateRewardsAndCustomers(customerId?: string, orderId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  if (orderId) revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/customers");
  if (customerId) revalidatePath(`/admin/customers/${customerId}`);
  revalidatePath("/admin/rewards");
  revalidatePath("/en/rewards");
  revalidatePath("/ar/rewards");
}

/**
 * Finds an existing customer by normalized Qatar phone or creates a guest/WhatsApp profile.
 */
export async function upsertCustomerRecord(
  supabase: ReturnType<typeof createAdminClient>,
  params: { phone: string; fullName: string; email?: string | null }
): Promise<{ id: string; points_balance: number; lifetime_earned: number; lifetime_redeemed: number } | null> {
  const normalizedPhone = normalizeQatarPhone(params.phone);
  if (!normalizedPhone || normalizedPhone.length < 6) return null;

  const displayPhone = formatQatarPhoneDisplay(normalizedPhone);
  const now = new Date().toISOString();

  const { data: existing, error: selectErr } = await supabase
    .from("customers")
    .select("id, full_name, email, points_balance, lifetime_earned, lifetime_redeemed")
    .eq("phone_normalized", normalizedPhone)
    .maybeSingle();

  if (selectErr) {
    // Gracefully bail out if customers table doesn't exist yet
    return null;
  }

  if (existing) {
    await supabase
      .from("customers")
      .update({
        full_name: existing.full_name || params.fullName.trim(),
        email: existing.email || params.email?.trim() || null,
        last_order_at: now,
        updated_at: now,
      })
      .eq("id", existing.id);

    return {
      id: existing.id,
      points_balance: Number(existing.points_balance || 0),
      lifetime_earned: Number(existing.lifetime_earned || 0),
      lifetime_redeemed: Number(existing.lifetime_redeemed || 0),
    };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("customers")
    .insert({
      phone_normalized: normalizedPhone,
      phone_display: displayPhone,
      full_name: params.fullName.trim() || "Customer",
      email: params.email?.trim() || null,
      is_registered: false,
      last_order_at: now,
    })
    .select("id, points_balance, lifetime_earned, lifetime_redeemed")
    .single();

  if (insertErr || !inserted) return null;

  return {
    id: inserted.id,
    points_balance: Number(inserted.points_balance || 0),
    lifetime_earned: Number(inserted.lifetime_earned || 0),
    lifetime_redeemed: Number(inserted.lifetime_redeemed || 0),
  };
}

/**
 * Recomputes pending_points for a customer directly from orders so it never drifts.
 */
export async function recomputeCustomerPendingPoints(
  supabase: ReturnType<typeof createAdminClient>,
  customerId: string
) {
  try {
    const { data } = await supabase
      .from("orders")
      .select("points_earned")
      .eq("customer_id", customerId)
      .eq("points_status", "pending");

    const pendingTotal = (data || []).reduce(
      (sum, row) => sum + Number(row.points_earned || 0),
      0
    );

    await supabase
      .from("customers")
      .update({
        pending_points: pendingTotal,
        updated_at: new Date().toISOString(),
      })
      .eq("id", customerId);
  } catch {
    // ignore if migration not yet applied
  }
}

/* ======================================================================
   ORDER DELIVERY APPROVAL & POINTS CREDITING / REJECTION / REVERSAL
   ====================================================================== */

export async function approveOrderAndCreditPointsAction(orderId: string): Promise<{
  success: boolean;
  pointsCredited?: number;
  error?: string;
}> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const supabase = createAdminClient();
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return { success: false, error: "Order not found." };
    }

    if (order.points_status === "approved") {
      return {
        success: false,
        error: "Points have already been approved and credited for this order.",
      };
    }

    const settings = await getSiteSettings();
    const rate = settings.loyalty_program?.points_per_qar ?? DEFAULT_LOYALTY_SETTINGS.points_per_qar;
    const pointsToCredit =
      Number(order.points_earned || 0) > 0
        ? Number(order.points_earned)
        : calculateOrderPoints(Number(order.subtotal || order.total || 0), rate);

    // Ensure customer profile exists & is linked
    let customerId: string | null = order.customer_id || null;
    let currentBalance = 0;
    let currentLifetimeEarned = 0;

    if (!customerId) {
      const customer = await upsertCustomerRecord(supabase, {
        phone: order.customer_phone,
        fullName: order.customer_name,
        email: order.customer_email,
      });
      if (!customer) {
        return {
          success: false,
          error:
            "Loyalty tables not found. Please run the 20261216_loyalty_points_system.sql migration in Supabase first.",
        };
      }
      customerId = customer.id;
      currentBalance = customer.points_balance;
      currentLifetimeEarned = customer.lifetime_earned;
    } else {
      const { data: custRow } = await supabase
        .from("customers")
        .select("points_balance, lifetime_earned")
        .eq("id", customerId)
        .maybeSingle();
      currentBalance = Number(custRow?.points_balance || 0);
      currentLifetimeEarned = Number(custRow?.lifetime_earned || 0);
    }

    const now = new Date().toISOString();

    // Mark order delivered & points approved (guarded by neq points_status 'approved')
    const { data: updatedOrder, error: updateOrderErr } = await supabase
      .from("orders")
      .update({
        status: "delivered",
        customer_id: customerId,
        points_earned: pointsToCredit,
        points_status: "approved",
        points_approved_at: now,
        updated_at: now,
      })
      .eq("id", orderId)
      .neq("points_status", "approved")
      .select("id")
      .maybeSingle();

    if (updateOrderErr || !updatedOrder) {
      return {
        success: false,
        error: updateOrderErr?.message || "Order was already approved.",
      };
    }

    const newBalance = currentBalance + pointsToCredit;

    await supabase
      .from("customers")
      .update({
        points_balance: newBalance,
        lifetime_earned: currentLifetimeEarned + pointsToCredit,
        updated_at: now,
      })
      .eq("id", customerId);

    if (pointsToCredit > 0) {
      await supabase.from("points_transactions").insert({
        customer_id: customerId,
        order_id: orderId,
        type: "earn",
        points_delta: pointsToCredit,
        balance_after: newBalance,
        note: `Approved delivery for Order #${order.order_reference} (QAR ${Number(order.subtotal || order.total).toLocaleString()})`,
        created_by: session.email,
      });
    }

    await recomputeCustomerPendingPoints(supabase, customerId);
    revalidateRewardsAndCustomers(customerId, orderId);

    return { success: true, pointsCredited: pointsToCredit };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

export async function rejectOrderPointsAction(
  orderId: string,
  cancelOrder = true
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const supabase = createAdminClient();
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, customer_id, points_status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return { success: false, error: "Order not found." };
    }

    if (order.points_status === "approved") {
      return {
        success: false,
        error: "Points are already credited. Use Reverse Points instead.",
      };
    }

    const updateData: Record<string, unknown> = {
      points_status: "rejected",
      updated_at: new Date().toISOString(),
    };
    if (cancelOrder) {
      updateData.status = "cancelled";
    }

    const { error: updErr } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", orderId);

    if (updErr) throw updErr;

    if (order.customer_id) {
      await recomputeCustomerPendingPoints(supabase, order.customer_id);
    }

    revalidateRewardsAndCustomers(order.customer_id || undefined, orderId);
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

export async function reverseOrderPointsAction(
  orderId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const supabase = createAdminClient();
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, order_reference, customer_id, points_earned, points_status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return { success: false, error: "Order not found." };
    }

    if (order.points_status !== "approved" || !order.customer_id) {
      return { success: false, error: "Only approved orders can have points reversed." };
    }

    const pointsToReverse = Number(order.points_earned || 0);
    const { data: cust } = await supabase
      .from("customers")
      .select("points_balance, lifetime_earned")
      .eq("id", order.customer_id)
      .maybeSingle();

    const currentBalance = Number(cust?.points_balance || 0);
    const newBalance = Math.max(0, currentBalance - pointsToReverse);
    const newLifetimeEarned = Math.max(0, Number(cust?.lifetime_earned || 0) - pointsToReverse);
    const now = new Date().toISOString();

    await supabase
      .from("orders")
      .update({
        status: "cancelled",
        points_status: "reversed",
        updated_at: now,
      })
      .eq("id", orderId);

    await supabase
      .from("customers")
      .update({
        points_balance: newBalance,
        lifetime_earned: newLifetimeEarned,
        updated_at: now,
      })
      .eq("id", order.customer_id);

    if (pointsToReverse > 0) {
      await supabase.from("points_transactions").insert({
        customer_id: order.customer_id,
        order_id: orderId,
        type: "reverse",
        points_delta: -pointsToReverse,
        balance_after: newBalance,
        note: reason?.trim() || `Reversed points for cancelled/returned Order #${order.order_reference}`,
        created_by: session.email,
      });
    }

    revalidateRewardsAndCustomers(order.customer_id, orderId);
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

/* ======================================================================
   MANUAL / WHATSAPP / IN-STORE ORDER CREATION FROM ADMIN
   ====================================================================== */

export interface ManualOrderItemInput {
  productId?: string | null;
  productName: string;
  variantName?: string | null;
  price: number;
  quantity: number;
  imageUrl?: string | null;
}

export async function createManualOrderAction(input: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  area: string;
  deliveryNotes?: string;
  orderSource: OrderSource;
  items: ManualOrderItemInput[];
  deliveryFee?: number;
  creditPointsNow: boolean;
}): Promise<{
  success: boolean;
  orderReference?: string;
  pointsAwarded?: number;
  error?: string;
}> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    if (!input.customerName?.trim() || input.customerName.trim().length < 2) {
      return { success: false, error: "Please enter customer name." };
    }
    const normalizedPhone = normalizeQatarPhone(input.customerPhone || "");
    if (normalizedPhone.length < 8) {
      return { success: false, error: "Please enter a valid Qatar mobile number." };
    }
    if (!input.items || input.items.length === 0) {
      return { success: false, error: "Please add at least one product or custom item." };
    }

    const subtotal = input.items.reduce(
      (sum, it) => sum + Math.max(0, Number(it.price || 0)) * Math.max(1, Number(it.quantity || 1)),
      0
    );
    const deliveryFee = Math.max(0, Number(input.deliveryFee || 0));
    const total = subtotal + deliveryFee;

    const settings = await getSiteSettings();
    const rate = settings.loyalty_program?.points_per_qar ?? DEFAULT_LOYALTY_SETTINGS.points_per_qar;
    const pointsEarned = calculateOrderPoints(subtotal, rate);

    const supabase = createAdminClient();
    const customer = await upsertCustomerRecord(supabase, {
      phone: normalizedPhone,
      fullName: input.customerName.trim(),
      email: input.customerEmail?.trim() || null,
    });

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const prefix = input.orderSource === "whatsapp" ? "MD-WA" : input.orderSource === "in_store" ? "MD-POS" : "MD";
    const orderReference = `${prefix}-${dateStr}-${randomHex}`;
    const now = new Date().toISOString();

    const paymentLabel =
      input.orderSource === "whatsapp"
        ? "WhatsApp Order"
        : input.orderSource === "in_store"
        ? "In-Store Purchase"
        : "COD";

    const { data: orderData, error: orderErr } = await supabase
      .from("orders")
      .insert({
        order_reference: orderReference,
        customer_name: input.customerName.trim(),
        customer_phone: formatQatarPhoneDisplay(normalizedPhone),
        customer_email: input.customerEmail?.trim() || null,
        area: input.area?.trim() || "Doha - Qatar",
        delivery_notes: input.deliveryNotes?.trim() || null,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        status: input.creditPointsNow ? "delivered" : "pending",
        payment_method: paymentLabel,
        customer_id: customer?.id || null,
        order_source: input.orderSource,
        points_earned: pointsEarned,
        points_status:
          pointsEarned <= 0 ? "none" : input.creditPointsNow ? "approved" : "pending",
        points_approved_at: input.creditPointsNow && pointsEarned > 0 ? now : null,
      })
      .select("id")
      .single();

    if (orderErr || !orderData) {
      return {
        success: false,
        error:
          orderErr?.message ||
          "Failed to create order. Ensure the loyalty SQL migration has been run.",
      };
    }

    const itemsPayload = input.items.map((it) => ({
      order_id: orderData.id,
      product_id: it.productId || null,
      product_name: it.productName.trim(),
      variant_name: it.variantName?.trim() || null,
      price: Math.max(0, Number(it.price || 0)),
      quantity: Math.max(1, Number(it.quantity || 1)),
      total_price: Math.max(0, Number(it.price || 0)) * Math.max(1, Number(it.quantity || 1)),
      product_image_url: it.imageUrl || null,
    }));

    await supabase.from("order_items").insert(itemsPayload);

    if (customer && pointsEarned > 0) {
      if (input.creditPointsNow) {
        const newBalance = customer.points_balance + pointsEarned;
        await supabase
          .from("customers")
          .update({
            points_balance: newBalance,
            lifetime_earned: customer.lifetime_earned + pointsEarned,
            updated_at: now,
          })
          .eq("id", customer.id);

        await supabase.from("points_transactions").insert({
          customer_id: customer.id,
          order_id: orderData.id,
          type: "earn",
          points_delta: pointsEarned,
          balance_after: newBalance,
          note: `${paymentLabel} #${orderReference} (QAR ${subtotal.toLocaleString()})`,
          created_by: session.email,
        });
      } else {
        await recomputeCustomerPendingPoints(supabase, customer.id);
      }
    }

    revalidateRewardsAndCustomers(customer?.id, orderData.id);
    return {
      success: true,
      orderReference,
      pointsAwarded: input.creditPointsNow ? pointsEarned : 0,
    };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

/* ======================================================================
   ADMIN CUSTOMER POINTS ADJUSTMENT & PIN RESET
   ====================================================================== */

export async function adjustCustomerPointsAction(input: {
  customerId: string;
  delta: number;
  note: string;
}): Promise<{ success: boolean; newBalance?: number; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const delta = Math.trunc(Number(input.delta));
    if (!Number.isFinite(delta) || delta === 0) {
      return { success: false, error: "Please enter a non-zero points adjustment." };
    }
    if (!input.note?.trim()) {
      return { success: false, error: "Please enter a short reason for this adjustment." };
    }

    const supabase = createAdminClient();
    const { data: cust, error } = await supabase
      .from("customers")
      .select("id, points_balance, lifetime_earned")
      .eq("id", input.customerId)
      .maybeSingle();

    if (error || !cust) {
      return { success: false, error: "Customer not found." };
    }

    const currentBalance = Number(cust.points_balance || 0);
    const newBalance = Math.max(0, currentBalance + delta);
    const actualDelta = newBalance - currentBalance;

    await supabase
      .from("customers")
      .update({
        points_balance: newBalance,
        lifetime_earned:
          actualDelta > 0
            ? Number(cust.lifetime_earned || 0) + actualDelta
            : Number(cust.lifetime_earned || 0),
        updated_at: new Date().toISOString(),
      })
      .eq("id", cust.id);

    await supabase.from("points_transactions").insert({
      customer_id: cust.id,
      type: "adjust",
      points_delta: actualDelta,
      balance_after: newBalance,
      note: input.note.trim(),
      created_by: session.email,
    });

    revalidateRewardsAndCustomers(cust.id);
    return { success: true, newBalance };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

export async function resetCustomerPinAction(input: {
  customerId: string;
  newPassword: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const pin = (input.newPassword || "").trim();
    if (pin.length < 4) {
      return { success: false, error: "New PIN / Password must be at least 4 characters." };
    }

    const supabase = createAdminClient();
    const { error } = await supabase
      .from("customers")
      .update({
        password_hash: hashCustomerPassword(pin),
        is_registered: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.customerId);

    if (error) throw error;

    revalidateRewardsAndCustomers(input.customerId);
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

/* ======================================================================
   REWARD PRODUCTS CRUD (LINKED EXISTING PRODUCT OR NEW STANDALONE UPLOAD)
   ====================================================================== */

export async function createRewardProductAction(data: {
  linked_product_id?: string | null;
  title: string;
  title_ar?: string | null;
  description?: string | null;
  description_ar?: string | null;
  image_url: string;
  points_cost: number;
  stock: number;
  display_order?: number;
  is_active?: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    if (!data.title?.trim()) return { success: false, error: "Reward title is required." };
    if (!data.image_url?.trim()) return { success: false, error: "Reward image is required." };
    const pointsCost = Math.trunc(Number(data.points_cost));
    if (!Number.isFinite(pointsCost) || pointsCost <= 0) {
      return { success: false, error: "Points required must be greater than 0." };
    }

    const supabase = createAdminClient();
    const { error } = await supabase.from("reward_products").insert({
      linked_product_id: data.linked_product_id || null,
      title: data.title.trim(),
      title_ar: data.title_ar?.trim() || null,
      description: data.description?.trim() || null,
      description_ar: data.description_ar?.trim() || null,
      image_url: data.image_url.trim(),
      points_cost: pointsCost,
      stock: Math.max(0, Math.trunc(Number(data.stock) || 0)),
      display_order: Math.trunc(Number(data.display_order) || 0),
      is_active: data.is_active ?? true,
    });

    if (error) throw error;

    revalidateRewardsAndCustomers();
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

export async function updateRewardProductAction(
  id: string,
  data: {
    linked_product_id?: string | null;
    title?: string;
    title_ar?: string | null;
    description?: string | null;
    description_ar?: string | null;
    image_url?: string;
    points_cost?: number;
    stock?: number;
    display_order?: number;
    is_active?: boolean;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const supabase = createAdminClient();
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.linked_product_id !== undefined) payload.linked_product_id = data.linked_product_id || null;
    if (data.title !== undefined) payload.title = data.title.trim();
    if (data.title_ar !== undefined) payload.title_ar = data.title_ar?.trim() || null;
    if (data.description !== undefined) payload.description = data.description?.trim() || null;
    if (data.description_ar !== undefined) payload.description_ar = data.description_ar?.trim() || null;
    if (data.image_url !== undefined) payload.image_url = data.image_url.trim();
    if (data.points_cost !== undefined) payload.points_cost = Math.max(1, Math.trunc(Number(data.points_cost)));
    if (data.stock !== undefined) payload.stock = Math.max(0, Math.trunc(Number(data.stock)));
    if (data.display_order !== undefined) payload.display_order = Math.trunc(Number(data.display_order));
    if (data.is_active !== undefined) payload.is_active = data.is_active;

    const { error } = await supabase.from("reward_products").update(payload).eq("id", id);
    if (error) throw error;

    revalidateRewardsAndCustomers();
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

export async function deleteRewardProductAction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const supabase = createAdminClient();
    const { error } = await supabase.from("reward_products").delete().eq("id", id);
    if (error) throw error;

    revalidateRewardsAndCustomers();
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}

/* ======================================================================
   REWARD REDEMPTIONS MANAGEMENT (APPROVE / DELIVER / REJECT + AUTO-REFUND)
   ====================================================================== */

export async function updateRedemptionStatusAction(input: {
  redemptionId: string;
  status: RedemptionStatus;
  adminNotes?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    const supabase = createAdminClient();
    const { data: redemption, error: fetchErr } = await supabase
      .from("reward_redemptions")
      .select("*")
      .eq("id", input.redemptionId)
      .maybeSingle();

    if (fetchErr || !redemption) {
      return { success: false, error: "Redemption request not found." };
    }

    if (redemption.status === "rejected" && input.status !== "rejected") {
      return {
        success: false,
        error: "Rejected redemptions have already refunded points and cannot be re-opened.",
      };
    }

    const now = new Date().toISOString();
    const { error: updErr } = await supabase
      .from("reward_redemptions")
      .update({
        status: input.status,
        admin_notes: input.adminNotes !== undefined ? input.adminNotes.trim() || null : redemption.admin_notes,
        updated_at: now,
      })
      .eq("id", redemption.id);

    if (updErr) throw updErr;

    // Auto-refund points & restore reward stock if newly rejected
    if (input.status === "rejected" && redemption.status !== "rejected") {
      const pointsSpent = Number(redemption.points_spent || 0);
      const { data: cust } = await supabase
        .from("customers")
        .select("points_balance, lifetime_redeemed")
        .eq("id", redemption.customer_id)
        .maybeSingle();

      if (cust && pointsSpent > 0) {
        const newBalance = Number(cust.points_balance || 0) + pointsSpent;
        const newRedeemed = Math.max(0, Number(cust.lifetime_redeemed || 0) - pointsSpent);

        await supabase
          .from("customers")
          .update({
            points_balance: newBalance,
            lifetime_redeemed: newRedeemed,
            updated_at: now,
          })
          .eq("id", redemption.customer_id);

        await supabase.from("points_transactions").insert({
          customer_id: redemption.customer_id,
          redemption_id: redemption.id,
          type: "refund",
          points_delta: pointsSpent,
          balance_after: newBalance,
          note: `Redemption #${redemption.reference_no} rejected — ${pointsSpent.toLocaleString()} pts refunded`,
          created_by: session.email,
        });
      }

      if (redemption.reward_product_id) {
        const { data: rp } = await supabase
          .from("reward_products")
          .select("stock")
          .eq("id", redemption.reward_product_id)
          .maybeSingle();
        if (rp) {
          await supabase
            .from("reward_products")
            .update({ stock: Number(rp.stock || 0) + 1, updated_at: now })
            .eq("id", redemption.reward_product_id);
        }
      }
    }

    revalidateRewardsAndCustomers(redemption.customer_id);
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: (err as Error).message };
  }
}
