"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * THE CART
 *
 * The basket lives on the server now, not in this browser. That means it
 * follows the customer from their phone to their laptop, survives clearing
 * browser data, and is the same basket the checkout reads when the order is
 * placed — so what they see and what they are charged for cannot disagree.
 *
 * Signed out, the basket is tied to a cookie. No account needed. When somebody
 * signs in, the server merges that guest basket into their account.
 *
 * Every change here is optimistic: the number on screen updates immediately
 * and the request goes off in the background. On a slow connection, waiting
 * for a round trip before the cart badge moves feels broken.
 */

export type CartLine = {
  key: string;
  productId: string;
  variantId: string;
  slug: string;
  title: string;
  image: string;
  size: string;
  colour: string;
  price: number;
  quantity: number;
  stock: number;
  lineTotal: number;
};

type CartState = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  delivery: number;
  total: number;
  amountToFreeDelivery: number;
};

const EMPTY: CartState = {
  lines: [],
  count: 0,
  subtotal: 0,
  delivery: 0,
  total: 0,
  amountToFreeDelivery: 0,
};

type CartContextValue = CartState & {
  /** False until the basket has been fetched, so nothing flashes "empty". */
  hydrated: boolean;
  /** True while a change is in flight, for disabling buttons. */
  busy: boolean;
  error: string | null;
  add: (productId: string, variantId: string, quantity?: number) => Promise<boolean>;
  setQuantity: (variantId: string, quantity: number) => Promise<void>;
  remove: (variantId: string) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Every endpoint returns the whole recalculated basket, so we just store it. */
  const applyResponse = useCallback(async (response: Response) => {
    const payload = await response.json();

    if (!response.ok) {
      setError(payload.error ?? "Could not update your cart.");
      return false;
    }

    setState(payload.data as CartState);
    setError(null);
    return true;
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/cart");
      if (response.ok) {
        const payload = await response.json();
        setState(payload.data as CartState);
      }
    } catch {
      // Offline. Keep whatever is on screen rather than blanking the cart.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(
    async (_productId: string, variantId: string, quantity = 1) => {
      setBusy(true);
      try {
        const response = await fetch("/api/cart", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ variantId, quantity }),
        });
        return await applyResponse(response);
      } catch {
        setError("Could not reach the server. Check your connection.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [applyResponse],
  );

  const setQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      /*
        Update the screen first, then tell the server. If the request fails,
        `refresh` puts the real numbers back.
      */
      setState((current) => {
        const lines =
          quantity <= 0
            ? current.lines.filter((line) => line.variantId !== variantId)
            : current.lines.map((line) =>
                line.variantId === variantId
                  ? { ...line, quantity, lineTotal: line.price * quantity }
                  : line,
              );

        return {
          ...current,
          lines,
          count: lines.reduce((sum, line) => sum + line.quantity, 0),
        };
      });

      setBusy(true);
      try {
        const response = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ variantId, quantity }),
        });
        if (!(await applyResponse(response))) await refresh();
      } catch {
        setError("Could not reach the server.");
        await refresh();
      } finally {
        setBusy(false);
      }
    },
    [applyResponse, refresh],
  );

  const remove = useCallback(
    async (variantId: string) => {
      setState((current) => {
        const lines = current.lines.filter((line) => line.variantId !== variantId);
        return { ...current, lines, count: lines.reduce((s, l) => s + l.quantity, 0) };
      });

      setBusy(true);
      try {
        const response = await fetch(`/api/cart/${encodeURIComponent(variantId)}`, {
          method: "DELETE",
        });
        if (!(await applyResponse(response))) await refresh();
      } catch {
        await refresh();
      } finally {
        setBusy(false);
      }
    },
    [applyResponse, refresh],
  );

  const clear = useCallback(async () => {
    setState(EMPTY);
    try {
      await fetch("/api/cart", { method: "DELETE" });
    } catch {
      // The order already succeeded; an unemptied basket is not worth an error.
    }
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({ ...state, hydrated, busy, error, add, setQuantity, remove, clear, refresh }),
    [state, hydrated, busy, error, add, setQuantity, remove, clear, refresh],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
