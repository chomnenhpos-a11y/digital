import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "../../../../lib/alert";
import { useTranslation } from "react-i18next";

import { useCreatePOSOrderMutation } from "../../../../queries/orders/useOrderQueries";
import { useProductsQuery } from "../../../../queries/products/useProductQueries";
import { useCategoriesQuery } from "../../../../queries/categories/useCategoryQueries";

import { useAuth } from "../../../../hooks/useAuth";
import { getCategoryDisplayName } from "../../Categories/utils/categoryUtils";
import {
  findProductByBarcode,
  getProductBarcodeValue,
} from "../../Products/utils/productBarcode";

const INITIAL_CUSTOMER = {
  name: "",
  phone: "",
  address: "",
  deliveryFee: "",
  status: "Pending",
  paymentStatus: "Unpaid",
};

export default function useSalesForm() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const shopCode =
    user?.shop?.code ||
    user?.shop?.shop_code ||
    user?.shop_code ||
    user?.shopCode ||
    null;

  const {
    data: products = [],
    isPending: isProductsLoading,
  } = useProductsQuery();

  const {
    data: categories = [],
    isPending: isCategoriesLoading,
  } = useCategoriesQuery();

  const createPOSOrderMutation = useCreatePOSOrderMutation();

  const isLoading =
    isProductsLoading ||
    isCategoriesLoading ||
    createPOSOrderMutation.isPending;

  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const lastScanRef = useRef({ code: "", time: 0 });

  const [filters, setFilters] = useState({
    category: "",
  });

  const filterOptions = useMemo(() => {
    const uniqueCategoryNames = [
      ...new Set(
        categories
          .map((category) => getCategoryDisplayName(category, i18n?.language))
          .filter(Boolean)
      ),
    ];

    return [
      {
        key: "category",
        label: t("products.category") || "Category",
        options: [
          t("common.all"),
          ...uniqueCategoryNames,
        ],
        searchable: true,
      },
    ];
  }, [categories, t, i18n?.language]);

  const handleFilterChange = (key, value) => {
    setFilters((previousFilters) => ({
      ...previousFilters,
      [key]: value,
    }));
  };

  const getStock = (product) => {
    const stock = Number(
      product?.stockQuantity ??
      product?.stock ??
      0
    );

    return Math.max(
      0,
      Number.isFinite(stock) ? stock : 0
    );
  };

  const handleAddToCart = (product) => {
    const stock = getStock(product);

    if (stock <= 0) {
      Swal.fire({
        icon: "warning",
        title: t("sales.outOfStock"),
        text: t("sales.productOutOfStock"),
        confirmButtonColor: "#3b82f6",
        confirmButtonText: t("common.gotIt"),
      });

      return false;
    }

    const existingItem = cart.find(
      (item) => Number(item.id) === Number(product.id)
    );

    if (existingItem) {
      const currentQuantity =
        Number(existingItem.quantity) || 0;

      if (currentQuantity >= stock) {
        Swal.fire({
          icon: "warning",
          title: t("sales.outOfStock"),
          text: `ទំនិញនេះមានត្រឹម ${stock} ប៉ុណ្ណោះ`,
          timer: 1500,
          showConfirmButton: false,
        });

        return false;
      }

      setCart((previousCart) =>
        previousCart.map((item) =>
          Number(item.id) === Number(product.id)
            ? {
                ...item,
                quantity: currentQuantity + 1,
              }
            : item
        )
      );

      return true;
    }

    setCart((previousCart) => [
      ...previousCart,
      {
        ...product,
        quantity: 1,
      },
    ]);

    return true;
  };

  const handleBarcodeScan = (scannedCode) => {
    const normalizedCode = String(scannedCode ?? "").trim();
    if (!normalizedCode) return false;

    const now = Date.now();
    // Prevent duplicate triggers if both keydown burst and SearchBar fallback fire for the same scan
    if (
      lastScanRef.current.code === normalizedCode.toLowerCase() &&
      now - lastScanRef.current.time < 300
    ) {
      return false;
    }
    lastScanRef.current = { code: normalizedCode.toLowerCase(), time: now };

    const matchedProduct = findProductByBarcode(products, normalizedCode, {
      activeOnly: true,
    });

    if (!matchedProduct) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "warning",
        title: t("sales.barcodeNotFound", { code: normalizedCode }),
        timer: 1800,
        showConfirmButton: false,
      });
      return false;
    }

    const added = handleAddToCart(matchedProduct);
    setSearch("");

    if (added) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: t("sales.barcodeAdded", { name: matchedProduct.name }),
        timer: 1200,
        showConfirmButton: false,
      });
    }

    return added;
  };

  // Fallback for mobile/Bluetooth scanners or IMEs that update SearchBar value
  // without standard keydown events: auto-adds when search exact-matches a barcode
  const handleBarcodeScanRef = useRef(handleBarcodeScan);
  handleBarcodeScanRef.current = handleBarcodeScan;

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 3 || isProductsLoading) return undefined;

    const exactMatch = findProductByBarcode(products, trimmed, {
      activeOnly: true,
    });
    if (!exactMatch) return undefined;

    const timer = setTimeout(() => {
      handleBarcodeScanRef.current(trimmed);
    }, 250);

    return () => clearTimeout(timer);
  }, [search, products, isProductsLoading]);

  const handleUpdateQuantity = (id, quantity) => {
    const newQuantity = Number(quantity);

    if (
      !Number.isFinite(newQuantity) ||
      newQuantity <= 0
    ) {
      setCart((previousCart) =>
        previousCart.filter(
          (item) => Number(item.id) !== Number(id)
        )
      );

      return;
    }

    setCart((previousCart) =>
      previousCart
        .map((item) => {
          if (Number(item.id) !== Number(id)) {
            return item;
          }

          const stock = getStock(item);

          if (stock <= 0) {
            return null;
          }

          return {
            ...item,
            quantity: Math.min(newQuantity, stock),
          };
        })
        .filter(Boolean)
    );
  };

  const handleSetSpecialDiscount = (id, specialDiscount) => {
    setCart((previousCart) =>
      previousCart.map((item) => {
        if (Number(item.id) !== Number(id)) {
          return item;
        }

        const basePrice =
          Number(item?.salePrice ?? item?.price ?? 0) || 0;

        if (!specialDiscount) {
          return {
            ...item,
            specialDiscount: null,
            specialPrice: null,
          };
        }

        const type =
          specialDiscount.type === "amount" ? "amount" : "percent";

        const rawValue = Math.max(0, Number(specialDiscount.value) || 0);
        const value =
          type === "percent"
            ? Math.min(rawValue, 100)
            : Math.min(rawValue, basePrice);

        const amount =
          type === "percent" ? (value / 100) * basePrice : value;

        return {
          ...item,
          specialDiscount: { type, value },
          specialPrice: +Math.max(0, basePrice - amount).toFixed(2),
        };
      })
    );
  };

  const handleRemoveItem = (id) => {
    setCart((previousCart) =>
      previousCart.filter(
        (item) => Number(item.id) !== Number(id)
      )
    );
  };

  const subtotal = useMemo(() => {
    return cart.reduce((total, item) => {
      const basePrice =
        Number(item?.salePrice ?? item?.price ?? 0) || 0;

      const price =
        item.specialPrice != null
          ? Number(item.specialPrice) || 0
          : basePrice;

      const quantity =
        Number(item?.quantity) || 0;

      return total + price * quantity;
    }, 0);
  }, [cart]);

  const filterProducts = useMemo(() => {
    const searchValue = search
      .trim()
      .toLowerCase();

    return products.filter((product) => {
      // Hide products marked inactive (status === 1) — they are not sellable
      if (String(product?.status) === "1") {
        return false;
      }

      const productName = String(
        product?.name || ""
      ).toLowerCase();

      const productSku = String(
        product?.sku || ""
      ).toLowerCase();

      const productBarcode = getProductBarcodeValue(product).toLowerCase();

      const productCategory =
        product?.categoryName ||
        product?.category?.name ||
        "";

      const matchesSearch =
        !searchValue ||
        productName.includes(searchValue) ||
        productSku.includes(searchValue) ||
        productBarcode.includes(searchValue);

      const matchesCategory =
        !filters.category ||
        filters.category === t("common.all") ||
        productCategory === filters.category ||
        product?.categoryNameLocal === filters.category ||
        getCategoryDisplayName(product, i18n?.language) === filters.category;

      return matchesSearch && matchesCategory;
    });
  }, [
    products,
    search,
    filters.category,
    t,
    i18n?.language,
  ]);

  const handleCheckout = async ({ customerInfo }) => {
    if (cart.length === 0) {
      await Swal.fire({
        icon: "warning",
        title: t("common.cartEmpty"),
        text: t("common.addProductsFirst"),
        confirmButtonColor: "#3b82f6",
        confirmButtonText: t("common.gotIt"),
      });

      return null;
    }

    const invalidStockItem = cart.find((item) => {
      const stock = getStock(item);
      const quantity =
        Number(item?.quantity) || 0;

      return (
        stock <= 0 ||
        quantity <= 0 ||
        quantity > stock
      );
    });

    if (invalidStockItem) {
      await Swal.fire({
        icon: "warning",
        title: t("sales.outOfStock"),
        text: `${invalidStockItem.name} ${t(
          "sales.stockChanged"
        )}`,
        confirmButtonColor: "#3b82f6",
        confirmButtonText: t("common.gotIt"),
      });

      return null;
    }

    if (!shopCode) {
      console.error(
        "Shop code is missing from authenticated user:",
        user
      );

      await Swal.fire({
        icon: "error",
        title: t("common.failed"),
        text:
          "Shop information is missing. " +
          "Please log in again.",
        confirmButtonColor: "#3b82f6",
        confirmButtonText: t("common.gotIt"),
      });

      return null;
    }

    let newOrder;
    let statusUpdateFailed = false;

    try {
      const mutationResponse =
        await createPOSOrderMutation.mutateAsync({
          shop_code: shopCode,
          paymentStatus: customerInfo.paymentStatus,
          items: cart,
          subtotal,
          delivery:
            Number(customerInfo?.deliveryFee) || 0,
          customerInfo,
        });

      const createdOrder =
        mutationResponse?.data?.data ??
        mutationResponse?.data ??
        mutationResponse;

      if (!createdOrder?.id) {
        throw new Error(
          "Create-order API returned an invalid response."
        );
      }

      newOrder = {
        ...createdOrder,
        shop_code:
          createdOrder?.shop_code ||
          createdOrder?.shopCode ||
          shopCode,
      };

      console.log(
        "Created order:",
        createdOrder
      );

      console.log(
        "Order prepared for Telegram:",
        newOrder
      );
    } catch (error) {
      console.error(
        "Checkout could not be completed:",
        error
      );

      if (error.createdOrder?.id) {
        newOrder = { ...error.createdOrder, shop_code: shopCode };
        statusUpdateFailed = true;
      } else {
        await Swal.fire({
          icon: "error",
          title: t("common.failed"),
          text:
            error?.response?.data?.message ||
            error?.response?.data?.error ||
            error?.message ||
            t("sales.createOrderError"),
          confirmButtonColor: "#3b82f6",
          confirmButtonText: t("common.gotIt"),
        });

        return null;
      }
    }

    setCart([]);
    setSearch("");
    setFilters({
      category: "",
    });

    await Swal.fire({
      icon: statusUpdateFailed ? "warning" : "success",
      title: t(statusUpdateFailed ? "sales.orderCreatedStatusFailed" : "sales.orderSuccess"),
      ...(statusUpdateFailed && {
        text: t("sales.orderCreatedStatusFailedMessage", {
          orderNo: newOrder.orderNo || newOrder.orderNumber || newOrder.id,
        }),
      }),
      confirmButtonColor: "#3b82f6",
      confirmButtonText: t("common.great"),
      showClass: {
        popup:
          "animate__animated animate__fadeInDown",
      },
    });

    return newOrder;
  };

  return {
    search,
    setSearch,

    filters,
    handleFilterChange,
    filterOptions,

    filterProducts,

    cart,
    handleAddToCart,
    handleBarcodeScan,
    handleUpdateQuantity,
    handleRemoveItem,
    handleSetSpecialDiscount,

    handleCheckout,

    subtotal,
    INITIAL_CUSTOMER,
    isLoading,
    shopCode,
  };
}
