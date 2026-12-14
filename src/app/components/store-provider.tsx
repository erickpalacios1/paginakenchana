"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { ShopProduct } from "../lib/shop";

interface StoreContextValue {
  category: string;
  fandom: string;
  favorites: number[];
  cart: ShopProduct[];
  cartOpen: boolean;
  mobileNavOpen: boolean;
  setCategory: (category: string) => void;
  setFandom: (fandom: string) => void;
  resetFilters: () => void;
  selectCategory: (category: string) => void;
  toggleFavorite: (id: number) => void;
  addToCart: (product: ShopProduct, open?: boolean) => void;
  decreaseFromCart: (id: number) => void;
  removeFromCart: (id: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleTheme: () => void;
  toggleMobileNav: () => void;
  closeMobileNav: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "kenchana-cart";
const FAVORITES_KEY = "kenchana-favorites";

export function StoreProvider({
  children,
  products = [],
}: {
  children: ReactNode;
  products?: ShopProduct[];
}) {
  const [category, setCategory] = useState("Todos");
  const [fandom, setFandom] = useState("Todos");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [cart, setCart] = useState<ShopProduct[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [restored, setRestored] = useState(false);

  // Recupera carrito y favoritos guardados, usando precios y stock actuales.
  // Se hace después de montar para que el HTML del servidor coincida con el del cliente.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
      const favs: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
      const byId = new Map(products.map((product) => [product.id, product]));
      const counts = new Map<number, number>();
      const restoredCart: ShopProduct[] = [];
      if (Array.isArray(ids)) {
        for (const id of ids) {
          const product = byId.get(id);
          const count = counts.get(id) ?? 0;
          if (product && count < product.stock && restoredCart.length < 40) {
            restoredCart.push(product);
            counts.set(id, count + 1);
          }
        }
      }
      setCart(restoredCart);
      if (Array.isArray(favs)) {
        setFavorites(favs.filter((id): id is number => byId.has(id)));
      }
    } catch {
      /* almacenamiento no disponible */
    }
    setRestored(true);
  }, [products]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart.map((product) => product.id)));
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [cart, favorites, restored]);

  // Bloquea el scroll de la página mientras el carrito está abierto.
  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCartOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const resetFilters = () => {
    setCategory("Todos");
    setFandom("Todos");
  };

  const selectCategory = (nextCategory: string) => {
    setCategory(nextCategory);
    setFandom("Todos");
  };

  const toggleFavorite = (id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const addToCart = (product: ShopProduct, open = true) => {
    if (product.stock === 0) {
      setFavorites((prev) =>
        prev.includes(product.id) ? prev : [...prev, product.id],
      );
      return;
    }
    setCart((prev) => prev.length < 40 && prev.filter((item) => item.id === product.id).length < product.stock
      ? [...prev, product]
      : prev);
    if (open) setCartOpen(true);
  };

  const decreaseFromCart = (id: number) => {
    setCart((prev) => {
      const index = prev.map((item) => item.id).lastIndexOf(id);
      return index === -1 ? prev : prev.filter((_, itemIndex) => itemIndex !== index);
    });
  };

  const removeFromCart = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleTheme = () => {
    const next =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("kenchana-theme", next);
    } catch {
      /* almacenamiento no disponible */
    }
  };

  return (
    <StoreContext.Provider
      value={{
        category,
        fandom,
        favorites,
        cart,
        cartOpen,
        mobileNavOpen,
        setCategory,
        setFandom,
        resetFilters,
        selectCategory,
        toggleFavorite,
        addToCart,
        decreaseFromCart,
        removeFromCart,
        clearCart: () => setCart([]),
        openCart: () => setCartOpen(true),
        closeCart: () => setCartOpen(false),
        toggleTheme,
        toggleMobileNav: () => setMobileNavOpen((prev) => !prev),
        closeMobileNav: () => setMobileNavOpen(false),
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore debe usarse dentro de StoreProvider");
  }
  return context;
}
