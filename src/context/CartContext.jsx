/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

const CartContext = createContext();

const CART_STORAGE_PREFIX = "shop_cart_v1:";
const RESERVED_ROOT_SEGMENTS = new Set([
  "",
  "admin",
  "login",
  "signin",
  "register",
  "signup",
  "forgot-password",
  "reset-password",
  "dashboard",
  "print",
  "print-receipt",
  "customer",
]);

export function extractShopCodeFromPathname(pathname) {
  if (typeof pathname !== "string") return "";
  const firstSegment = pathname.replace(/^\/+/, "").split("/")[0] || "";
  if (!firstSegment || RESERVED_ROOT_SEGMENTS.has(firstSegment.toLowerCase())) {
    return "";
  }
  try {
    return decodeURIComponent(firstSegment).trim().toLowerCase();
  } catch {
    return firstSegment.trim().toLowerCase();
  }
}

function getStorageKey(shopCode) {
  return `${CART_STORAGE_PREFIX}${shopCode}`;
}

function readStoredShopCart(shopCode) {
  if (!shopCode || typeof window === "undefined") return { ownerId: null, items: [] };
  try {
    const raw = window.sessionStorage.getItem(getStorageKey(shopCode));
    if (!raw) return { ownerId: null, items: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return { ownerId: null, items: [] };
    return {
      ownerId: parsed.ownerId ?? null,
      items: parsed.items,
    };
  } catch {
    return { ownerId: null, items: [] };
  }
}

function writeStoredShopCart(shopCode, ownerId, items) {
  if (!shopCode || typeof window === "undefined") return;
  try {
    if (!items || items.length === 0) {
      window.sessionStorage.removeItem(getStorageKey(shopCode));
      return;
    }
    // Persist minimal item info; live prices/stock are revalidated against products API
    const compactItems = items.map((item) => ({
      id: Number(item.id),
      productId: Number(item.productId ?? item.id),
      name: item.name || "",
      image: item.image || "",
      price: Number(item.price || 0),
      salePrice: Number(item.salePrice || 0),
      stockQuantity: Number(item.stockQuantity ?? item.stock ?? 0),
      stock: Number(item.stock ?? item.stockQuantity ?? 0),
      quantity: Number(item.quantity) || 1,
    }));
    window.sessionStorage.setItem(
      getStorageKey(shopCode),
      JSON.stringify({ ownerId: ownerId ?? null, items: compactItems })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearAllStoredShopCarts() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && key.startsWith(CART_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export function reconcileItemsWithLiveProducts(items, liveProducts) {
  if (!Array.isArray(items) || items.length === 0) return [];
  if (!Array.isArray(liveProducts) || liveProducts.length === 0) return items;

  const productMap = new Map();
  for (const prod of liveProducts) {
    if (prod?.id != null) {
      productMap.set(Number(prod.id), prod);
    }
  }

  return items
    .map((item) => {
      const live = productMap.get(Number(item.id));
      if (!live) return null;
      const stock = Math.max(0, Number(live.stockQuantity ?? live.stock ?? 0) || 0);
      if (stock <= 0) return null;
      const safeQuantity = Math.min(Math.max(1, Number(item.quantity) || 1), stock);
      return {
        ...live,
        quantity: safeQuantity,
      };
    })
    .filter(Boolean);
}

export function CartProvider({ children }) {
  const location = useLocation();
  const activeShopCode = useMemo(
    () => extractShopCodeFromPathname(location.pathname),
    [location.pathname]
  );

  const [cartItems, setCartItems] = useState([]);
  const [cartOwnerId, setCartOwnerId] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isScanningProcessing, setIsScanningProcessing] = useState(false);

  const deliveryFee = 2.5;

  // Load shop-scoped cart whenever active shop changes
  useEffect(() => {
    if (!activeShopCode) {
      setCartItems([]);
      return;
    }
    const stored = readStoredShopCart(activeShopCode);
    if (
      cartOwnerId !== null &&
      stored.ownerId !== null &&
      String(stored.ownerId) !== String(cartOwnerId)
    ) {
      // Never mix carts across different customer accounts
      setCartItems([]);
      writeStoredShopCart(activeShopCode, cartOwnerId, []);
      return;
    }
    setCartItems(stored.items);
  }, [activeShopCode, cartOwnerId]);

  const syncCartOwner = useCallback(
    (nextCustomerId) => {
      const normalizedNext = nextCustomerId != null ? String(nextCustomerId) : null;
      setCartOwnerId((prevOwner) => {
        if (prevOwner === normalizedNext) return prevOwner;

        // Logging out or switching from Account A -> Account B clears previous account's cart
        if (prevOwner !== null && prevOwner !== normalizedNext) {
          clearAllStoredShopCarts();
          setCartItems([]);
          setIsCartOpen(false);
          return normalizedNext;
        }

        // Guest -> Account A: keep current shop cart and tag it to Account A
        if (prevOwner === null && normalizedNext !== null && activeShopCode) {
          const stored = readStoredShopCart(activeShopCode);
          if (stored.ownerId && String(stored.ownerId) !== normalizedNext) {
            clearAllStoredShopCarts();
            setCartItems([]);
          } else if (stored.items.length > 0) {
            writeStoredShopCart(activeShopCode, normalizedNext, stored.items);
          }
        }

        return normalizedNext;
      });
    },
    [activeShopCode]
  );

  const persistUpdate = useCallback(
    (updater) => {
      setCartItems((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (activeShopCode) {
          writeStoredShopCart(activeShopCode, cartOwnerId, next);
        }
        return next;
      });
    },
    [activeShopCode, cartOwnerId]
  );

  const getStock = (product) => {
    const stock = product?.stockQuantity ?? product?.stock ?? 0;
    return Math.max(0, Number(stock) || 0);
  };

  const addToCart = (product, quantityToAdd = 1) => {
    if (!product?.id) {
      return {
        success: false,
        addedQuantity: 0,
        message: "ផលិតផលមិនត្រឹមត្រូវ",
      };
    }

    const count = Math.max(1, Number(quantityToAdd) || 1);
    const stock = getStock(product);

    if (stock <= 0) {
      return {
        success: false,
        addedQuantity: 0,
        message: "ទំនិញអស់ពីស្តុក",
      };
    }

    const existingItem = cartItems.find(
      (item) => Number(item.id) === Number(product.id)
    );

    const currentQuantity = Number(existingItem?.quantity) || 0;
    const remainingStock = Math.max(0, stock - currentQuantity);

    if (remainingStock <= 0) {
      return {
        success: false,
        addedQuantity: 0,
        message: `ទំនិញនេះមានត្រឹម ${stock} ប៉ុណ្ណោះ`,
      };
    }

    const allowedQuantity = Math.min(count, remainingStock);

    persistUpdate((prev) => {
      const existing = prev.find(
        (item) => Number(item.id) === Number(product.id)
      );

      if (existing) {
        return prev.map((item) =>
          Number(item.id) === Number(product.id)
            ? {
                ...item,
                quantity: Number(item.quantity) + allowedQuantity,
              }
            : item
        );
      }

      return [
        ...prev,
        {
          ...product,
          quantity: allowedQuantity,
        },
      ];
    });

    return {
      success: true,
      addedQuantity: allowedQuantity,
      message:
        allowedQuantity < count
          ? `អាចបន្ថែមបានត្រឹម ${allowedQuantity} ប៉ុណ្ណោះ`
          : "",
    };
  };

  const removeFromCart = (productId) => {
    persistUpdate((prev) =>
      prev.filter((item) => Number(item.id) !== Number(productId))
    );
  };

  const updateQuantity = (productId, quantity) => {
    const newQuantity = Number(quantity);

    if (!Number.isFinite(newQuantity) || newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    persistUpdate((prev) =>
      prev
        .map((item) => {
          if (Number(item.id) !== Number(productId)) {
            return item;
          }

          const stock = getStock(item);
          const safeQuantity = Math.min(newQuantity, stock);

          return {
            ...item,
            quantity: safeQuantity,
          };
        })
        .filter((item) => Number(item.quantity) > 0)
    );
  };

  const reconcileCartWithProducts = useCallback(
    (liveProducts) => {
      if (!Array.isArray(liveProducts) || liveProducts.length === 0) return;
      persistUpdate((prev) => reconcileItemsWithLiveProducts(prev, liveProducts));
    },
    [persistUpdate]
  );

  const cartTotal = cartItems.reduce((sum, item) => {
    const itemPrice = Number(item.salePrice || item.price || 0);
    const quantity = Number(item.quantity) || 0;

    return sum + itemPrice * quantity;
  }, 0);

  const cartCount = cartItems.reduce((sum, item) => {
    return sum + (Number(item.quantity) || 0);
  }, 0);

  const clearCart = useCallback(() => {
    persistUpdate([]);
  }, [persistUpdate]);

  const value = {
    activeShopCode,
    cartItems,
    isCartOpen,
    setIsCartOpen,
    deliveryFee,
    addToCart,
    removeFromCart,
    updateQuantity,
    reconcileCartWithProducts,
    syncCartOwner,
    cartTotal,
    cartCount,
    clearCart,
    isScanningProcessing,
    setIsScanningProcessing,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
