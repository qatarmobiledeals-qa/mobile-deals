"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface WishlistItemSnapshot {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  price: number;
  compare_at_price?: number | null;
  imageUrl: string;
  brandName?: string | null;
  brandNameAr?: string | null;
  stock?: number;
}

interface WishlistContextType {
  wishlist: string[];
  savedItems: Record<string, WishlistItemSnapshot>;
  toggleWishlist: (productId: string, snapshot?: WishlistItemSnapshot) => void;
  isInWishlist: (productId: string) => boolean;
  totalWishlist: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  hydrateMissingSnapshots: (items: WishlistItemSnapshot[]) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const WISHLIST_STORAGE_KEY = "mobile_deals_wishlist_v1";
const WISHLIST_META_STORAGE_KEY = "mobile_deals_wishlist_meta_v1";

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [savedItems, setSavedItems] = useState<Record<string, WishlistItemSnapshot>>({});
  const [isHydrated, setIsHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const stored = localStorage.getItem(WISHLIST_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setWishlist(parsed);
        }
        const storedMeta = localStorage.getItem(WISHLIST_META_STORAGE_KEY);
        if (storedMeta) {
          const parsedMeta = JSON.parse(storedMeta);
          if (parsedMeta && typeof parsedMeta === "object") {
            setSavedItems(parsedMeta);
          }
        }
      } catch (e) {
        console.warn("Could not load wishlist from localStorage", e);
      } finally {
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isHydrated) {
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
        localStorage.setItem(WISHLIST_META_STORAGE_KEY, JSON.stringify(savedItems));
      } catch (e) {
        console.warn("Could not save wishlist to localStorage", e);
      }
    }
  }, [wishlist, savedItems, isHydrated]);

  const toggleWishlist = useCallback(
    (productId: string, snapshot?: WishlistItemSnapshot) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          setSavedItems((meta) => {
            const copy = { ...meta };
            delete copy[productId];
            return copy;
          });
          return prev.filter((id) => id !== productId);
        }
        if (snapshot) {
          setSavedItems((meta) => ({ ...meta, [productId]: snapshot }));
        }
        return [...prev, productId];
      });
    },
    []
  );

  const hydrateMissingSnapshots = useCallback((items: WishlistItemSnapshot[]) => {
    if (!items || items.length === 0) return;
    setSavedItems((prev) => {
      const next = { ...prev };
      for (const item of items) {
        next[item.id] = item;
      }
      return next;
    });
  }, []);

  const isInWishlist = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        savedItems,
        toggleWishlist,
        isInWishlist,
        totalWishlist: wishlist.length,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        hydrateMissingSnapshots,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
