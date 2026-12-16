"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CUSTOMER_COOKIE_NAME,
  CustomerSessionPayload,
  formatQatarPhoneDisplay,
  hashCustomerPassword,
  normalizeQatarPhone,
  signCustomerToken,
  verifyCustomerPassword,
  verifyCustomerToken,
} from "@/lib/loyalty";
import type {
  Customer,
  Order,
  PointsTransaction,
  RewardRedemption,
} from "@/types/database";

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyCustomerToken(token);
  } catch {
    return null;
  }
}

async function setCustomerSessionCookie(payload: CustomerSessionPayload) {
  const token = signCustomerToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function registerCustomerAction(input: {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  locale?: string;
}): Promise<{ success: boolean; error?: string; customer?: Customer }> {
  const isAr = input.locale === "ar";
  try {
    const fullName = input.fullName?.trim() || "";
    const normalizedPhone = normalizeQatarPhone(input.phone || "");
    const displayPhone = formatQatarPhoneDisplay(normalizedPhone);
    const email = input.email?.trim().toLowerCase() || null;
    const password = (input.password || "").trim();

    if (fullName.length < 2) {
      return {
        success: false,
        error: isAr ? "يرجى إدخال الاسم الكامل." : "Please enter your full name.",
      };
    }
    if (normalizedPhone.length < 8) {
      return {
        success: false,
        error: isAr
          ? "يرجى إدخال رقم جوال قطري صالح."
          : "Please enter a valid Qatar mobile number.",
      };
    }
    if (password.length < 4) {
      return {
        success: false,
        error: isAr
          ? "يجب أن تتكون كلمة المرور / الرقم السري من 4 أحرف على الأقل."
          : "PIN / Password must be at least 4 characters.",
      };
    }

    const supabase = createAdminClient();
    const { data: existing, error: fetchErr } = await supabase
      .from("customers")
      .select("*")
      .eq("phone_normalized", normalizedPhone)
      .maybeSingle();

    if (fetchErr) {
      return {
        success: false,
        error: isAr
          ? "تعذر الوصول إلى نظام النقاط حالياً. يرجى المحاولة لاحقاً."
          : "Loyalty system is currently being set up. Please try again shortly.",
      };
    }

    const passwordHash = hashCustomerPassword(password);
    let savedCustomer: Customer;

    if (existing) {
      if (existing.is_registered && existing.password_hash) {
        return {
          success: false,
          error: isAr
            ? "يوجد حساب مسجل بهذا الرقم بالفعل. يرجى تسجيل الدخول."
            : "An account already exists with this mobile number. Please sign in instead.",
        };
      }

      // Upgrade existing Guest/WhatsApp customer record — preserves all past orders & points!
      const { data: updated, error: updateErr } = await supabase
        .from("customers")
        .update({
          full_name: fullName,
          email: email || existing.email,
          phone_display: displayPhone,
          password_hash: passwordHash,
          is_registered: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .select(
          "id, phone_normalized, phone_display, full_name, email, is_registered, points_balance, pending_points, lifetime_earned, lifetime_redeemed, notes, last_order_at, created_at, updated_at"
        )
        .single();

      if (updateErr || !updated) {
        throw updateErr || new Error("Failed to activate account.");
      }
      savedCustomer = updated as Customer;
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from("customers")
        .insert({
          phone_normalized: normalizedPhone,
          phone_display: displayPhone,
          full_name: fullName,
          email,
          password_hash: passwordHash,
          is_registered: true,
        })
        .select(
          "id, phone_normalized, phone_display, full_name, email, is_registered, points_balance, pending_points, lifetime_earned, lifetime_redeemed, notes, last_order_at, created_at, updated_at"
        )
        .single();

      if (insertErr || !inserted) {
        throw insertErr || new Error("Failed to create customer account.");
      }
      savedCustomer = inserted as Customer;
    }

    await setCustomerSessionCookie({
      customerId: savedCustomer.id,
      phone: savedCustomer.phone_normalized,
      name: savedCustomer.full_name,
      role: "customer",
      loggedAt: new Date().toISOString(),
    });

    revalidatePath("/admin/customers");
    return { success: true, customer: savedCustomer };
  } catch (err) {
    console.error("[registerCustomerAction] Error:", err);
    return {
      success: false,
      error: isAr
        ? "حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة مرة أخرى."
        : "Could not create account right now. Please try again.",
    };
  }
}

export async function loginCustomerAction(input: {
  phone: string;
  password: string;
  locale?: string;
}): Promise<{ success: boolean; error?: string; needsRegistration?: boolean; customer?: Customer }> {
  const isAr = input.locale === "ar";
  try {
    const normalizedPhone = normalizeQatarPhone(input.phone || "");
    const password = (input.password || "").trim();

    if (normalizedPhone.length < 8 || !password) {
      return {
        success: false,
        error: isAr
          ? "يرجى إدخال رقم الجوال وكلمة المرور."
          : "Please enter your mobile number and PIN/password.",
      };
    }

    const supabase = createAdminClient();
    const { data: customer, error } = await supabase
      .from("customers")
      .select("*")
      .eq("phone_normalized", normalizedPhone)
      .maybeSingle();

    if (error) {
      return {
        success: false,
        error: isAr
          ? "تعذر الاتصال بقاعدة البيانات حالياً."
          : "Unable to sign in right now. Please try again shortly.",
      };
    }

    if (!customer) {
      return {
        success: false,
        error: isAr
          ? "لم يتم العثور على حساب لهذا الرقم. يرجى إنشاء حساب جديد."
          : "No account found for this mobile number. Please create a new account.",
      };
    }

    if (!customer.is_registered || !customer.password_hash) {
      return {
        success: false,
        needsRegistration: true,
        error: isAr
          ? "وجدنا طلباتك السابقة بهذا الرقم! يرجى اختيار (إنشاء حساب) بنفس الرقم لتعيين رقم سري وعرض نقاطك."
          : "We found your previous orders under this number! Switch to Create Account with this mobile number to set your PIN and unlock your points.",
      };
    }

    if (!verifyCustomerPassword(password, customer.password_hash)) {
      return {
        success: false,
        error: isAr
          ? "الرقم السري أو كلمة المرور غير صحيحة."
          : "Incorrect PIN / password. Contact us on WhatsApp if you need a PIN reset.",
      };
    }

    await setCustomerSessionCookie({
      customerId: customer.id,
      phone: customer.phone_normalized,
      name: customer.full_name,
      role: "customer",
      loggedAt: new Date().toISOString(),
    });

    const { password_hash: _hidden, ...safeCustomer } = customer;
    void _hidden;
    return { success: true, customer: safeCustomer as Customer };
  } catch (err) {
    console.error("[loginCustomerAction] Error:", err);
    return {
      success: false,
      error: isAr ? "حدث خطأ غير متوقع." : "An unexpected error occurred.",
    };
  }
}

export async function logoutCustomerAction(): Promise<{ success: boolean }> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(CUSTOMER_COOKIE_NAME);
  } catch {
    // ignore
  }
  return { success: true };
}

export async function getCustomerPortalDataAction(): Promise<{
  authenticated: boolean;
  customer: Customer | null;
  orders: Order[];
  transactions: PointsTransaction[];
  redemptions: RewardRedemption[];
}> {
  const session = await getCustomerSession();
  if (!session) {
    return {
      authenticated: false,
      customer: null,
      orders: [],
      transactions: [],
      redemptions: [],
    };
  }

  try {
    const supabase = createAdminClient();
    const [custRes, ordersRes, txRes, redemptionsRes] = await Promise.all([
      supabase
        .from("customers")
        .select(
          "id, phone_normalized, phone_display, full_name, email, is_registered, points_balance, pending_points, lifetime_earned, lifetime_redeemed, notes, last_order_at, created_at, updated_at"
        )
        .eq("id", session.customerId)
        .maybeSingle(),
      supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("customer_id", session.customerId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("points_transactions")
        .select("*")
        .eq("customer_id", session.customerId)
        .order("created_at", { ascending: false })
        .limit(80),
      supabase
        .from("reward_redemptions")
        .select("*")
        .eq("customer_id", session.customerId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (!custRes.data) {
      return {
        authenticated: false,
        customer: null,
        orders: [],
        transactions: [],
        redemptions: [],
      };
    }

    return {
      authenticated: true,
      customer: custRes.data as Customer,
      orders: (ordersRes.data as Order[]) || [],
      transactions: (txRes.data as PointsTransaction[]) || [],
      redemptions: (redemptionsRes.data as RewardRedemption[]) || [],
    };
  } catch (err) {
    console.error("[getCustomerPortalDataAction] Error:", err);
    return {
      authenticated: false,
      customer: null,
      orders: [],
      transactions: [],
      redemptions: [],
    };
  }
}

export async function redeemRewardProductAction(input: {
  rewardProductId: string;
  deliveryMethod: "delivery" | "pickup";
  area?: string;
  deliveryNotes?: string;
  locale?: string;
}): Promise<{
  success: boolean;
  referenceNo?: string;
  newBalance?: number;
  error?: string;
}> {
  const isAr = input.locale === "ar";
  try {
    const session = await getCustomerSession();
    if (!session) {
      return {
        success: false,
        error: isAr
          ? "يرجى تسجيل الدخول أولاً لاستبدال النقاط."
          : "Please sign in first to redeem your points.",
      };
    }

    if (input.deliveryMethod === "delivery" && (!input.area || input.area.trim().length < 2)) {
      return {
        success: false,
        error: isAr
          ? "يرجى إدخال منطقة التوصيل في قطر."
          : "Please enter your delivery area in Qatar.",
      };
    }

    const supabase = createAdminClient();

    const [custRes, rewardRes] = await Promise.all([
      supabase.from("customers").select("*").eq("id", session.customerId).maybeSingle(),
      supabase.from("reward_products").select("*").eq("id", input.rewardProductId).maybeSingle(),
    ]);

    const customer = custRes.data;
    const reward = rewardRes.data;

    if (!customer) {
      return {
        success: false,
        error: isAr ? "الحساب غير موجود." : "Customer account not found.",
      };
    }

    if (!reward || !reward.is_active) {
      return {
        success: false,
        error: isAr
          ? "منتج المكافأة غير متاح حالياً."
          : "This reward item is currently unavailable.",
      };
    }

    if (Number(reward.stock) <= 0) {
      return {
        success: false,
        error: isAr ? "نفدت كمية هذه المكافأة حالياً." : "This reward is currently out of stock.",
      };
    }

    const cost = Number(reward.points_cost);
    const currentBalance = Number(customer.points_balance || 0);

    if (currentBalance < cost) {
      return {
        success: false,
        error: isAr
          ? `رصيدك الحالي (${currentBalance.toLocaleString()}) لا يكفي لهذه المكافأة (${cost.toLocaleString()} نقطة).`
          : `Insufficient points. You have ${currentBalance.toLocaleString()} pts, but need ${cost.toLocaleString()} pts.`,
      };
    }

    const newBalance = currentBalance - cost;
    const newLifetimeRedeemed = Number(customer.lifetime_redeemed || 0) + cost;

    // Optimistic concurrency check on points_balance to prevent double-spend race conditions
    const { data: updatedCust, error: deductErr } = await supabase
      .from("customers")
      .update({
        points_balance: newBalance,
        lifetime_redeemed: newLifetimeRedeemed,
        updated_at: new Date().toISOString(),
      })
      .eq("id", customer.id)
      .eq("points_balance", currentBalance)
      .select("id")
      .maybeSingle();

    if (deductErr || !updatedCust) {
      return {
        success: false,
        error: isAr
          ? "تم تحديث رصيدك للتو، يرجى تحديث الصفحة والمحاولة مرة أخرى."
          : "Your balance was just updated. Please refresh and try again.",
      };
    }

    // Decrement reward stock safely
    await supabase
      .from("reward_products")
      .update({
        stock: Math.max(0, Number(reward.stock) - 1),
        updated_at: new Date().toISOString(),
      })
      .eq("id", reward.id);

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const referenceNo = `MD-RWD-${dateStr}-${randomHex}`;

    const { data: redemptionRow, error: redemptionErr } = await supabase
      .from("reward_redemptions")
      .insert({
        reference_no: referenceNo,
        customer_id: customer.id,
        reward_product_id: reward.id,
        reward_title: reward.title,
        reward_image_url: reward.image_url,
        points_spent: cost,
        status: "pending",
        delivery_method: input.deliveryMethod,
        customer_name: customer.full_name,
        customer_phone: customer.phone_display,
        area: input.deliveryMethod === "delivery" ? input.area?.trim() || null : "Duhail Shop Pickup",
        delivery_notes: input.deliveryNotes?.trim() || null,
      })
      .select("id")
      .single();

    if (redemptionErr) {
      // Roll back points deduction if redemption insert failed
      await supabase
        .from("customers")
        .update({
          points_balance: currentBalance,
          lifetime_redeemed: Number(customer.lifetime_redeemed || 0),
        })
        .eq("id", customer.id);
      throw redemptionErr;
    }

    // Record immutable ledger entry
    await supabase.from("points_transactions").insert({
      customer_id: customer.id,
      redemption_id: redemptionRow.id,
      type: "redeem",
      points_delta: -cost,
      balance_after: newBalance,
      note: `Redeemed "${reward.title}" (#${referenceNo})`,
      created_by: "customer",
    });

    revalidatePath("/en/rewards");
    revalidatePath("/ar/rewards");
    revalidatePath("/admin/rewards");
    revalidatePath("/admin/customers");

    return {
      success: true,
      referenceNo,
      newBalance,
    };
  } catch (err) {
    console.error("[redeemRewardProductAction] Error:", err);
    return {
      success: false,
      error: isAr
        ? "تعذر إتمام الاستبدال حالياً. يرجى المحاولة مرة أخرى."
        : "Unable to complete redemption right now. Please try again.",
    };
  }
}
