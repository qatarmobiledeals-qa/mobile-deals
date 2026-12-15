"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CartItem } from "@/types/database";

interface CartContextType {
  items: CartItem[];
  addItem: (
    item: Omit<CartItem, "quantity">,
    quantity?: number,
    options?: { openDrawer?: boolean }
  ) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  whatsappNumber: string;
  currency: string;
  isHydrated: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "mobile_deals_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [whatsappNumber, setWhatsappNumber] = useState<string>("+97455000000");
  const [currency, setCurrency] = useState<string>("QAR");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  // Load from localStorage on mount only (client-safe, avoids hydration mismatch)
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const stored = localStorage.getItem(CART_STORAGE_KEY);
        if (stored) {
          setItems(JSON.parse(stored));
        }
      } catch (e) {
        console.warn("Could not load cart from localStorage", e);
      } finally {
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Fetch active site settings (including shipping charge, WhatsApp number, currency)
  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data = await res.json();
          if (typeof data.shipping_charge === "number" && data.shipping_charge >= 0) {
            setDeliveryFee(data.shipping_charge);
          }
          if (typeof data.whatsapp_number === "string" && data.whatsapp_number.trim()) {
            setWhatsappNumber(data.whatsapp_number.trim());
          }
          if (typeof data.currency === "string" && data.currency.trim()) {
            setCurrency(data.currency.trim());
          }
        }
      } catch (err) {
        console.warn("Could not fetch delivery charge from settings", err);
      }
    }
    loadSettings();
  }, []);

  // Sync to localStorage whenever items change
  useEffect(() => {
    if (isHydrated) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } catch (e) {
        console.warn("Could not save cart to localStorage", e);
      }
    }
  }, [items, isHydrated]);

  const addItem = useCallback(
    (
      item: Omit<CartItem, "quantity">,
      quantity = 1,
      options?: { openDrawer?: boolean }
    ) => {
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (i) => i.productId === item.productId && (i.variantId || null) === (item.variantId || null)
        );

        if (existingIndex > -1) {
          return prev.map((entry, idx) =>
            idx === existingIndex
              ? { ...entry, quantity: entry.quantity + quantity }
              : entry
          );
        }

        return [...prev, { ...item, quantity }];
      });

      if (options?.openDrawer !== false) {
        setIsDrawerOpen(true);
      }
    },
    []
  );

  const removeItem = useCallback((productId: string, variantId?: string | null) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantId || null) === (variantId || null))
      )
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, quantity: number, variantId?: string | null) => {
      if (quantity <= 0) {
        removeItem(productId, variantId);
        return;
      }

      setItems((prev) =>
        prev.map((i) => {
          if (i.productId === productId && (i.variantId || null) === (variantId || null)) {
            return { ...i, quantity };
          }
          return i;
        })
      );
    },
    [removeItem]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setIsDrawerOpen(false);
  }, []);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        deliveryFee,
        total,
        whatsappNumber,
        currency,
        isHydrated,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
