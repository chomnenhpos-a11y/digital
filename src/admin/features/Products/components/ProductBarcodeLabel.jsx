import React from "react";
import Barcode from "react-barcode";
import { getProductBarcodeValue } from "../utils/productBarcode";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

export default function ProductBarcodeLabel({
  product,
  compact = false,
  className = "",
}) {
  const { formatDualText } = useShopCurrency();
  const barcodeValue = getProductBarcodeValue(product);
  const salePrice = Number(product?.salePrice ?? product?.price ?? 0);

  return (
    <div
      className={`bg-white border border-slate-300 flex flex-col items-center justify-center text-center select-none ${
        compact ? "p-3" : "px-6 py-5"
      } ${className}`}
      style={{
        fontFamily:
          "'Geist Variable', 'Kantumruy Pro Variable', 'Kantumruy Pro', 'Battambang', 'Siemreap', 'Noto Sans Khmer', sans-serif",
      }}
    >
      <p
        className={`font-bold text-slate-900 leading-snug line-clamp-2 w-full ${
          compact ? "text-xs" : "text-lg"
        }`}
      >
        {product?.name || "Product Name"}
      </p>

      <p
        className={`font-black text-slate-900 tabular-nums ${
          compact ? "text-xs mb-1" : "text-lg mt-0.5 mb-2"
        }`}
      >
        {formatDualText(salePrice)}
      </p>

      <div className="w-full flex justify-center [&_svg]:block [&_svg]:max-w-full [&_svg]:h-auto">
        <Barcode
          value={barcodeValue}
          format="CODE128"
          renderer="svg"
          width={compact ? 1.5 : 2}
          height={compact ? 48 : 72}
          background="#ffffff"
          lineColor="#000000"
          margin={compact ? 4 : 6}
          displayValue={true}
          fontSize={compact ? 11 : 15}
          textMargin={compact ? 3 : 5}
          font="monospace"
        />
      </div>
    </div>
  );
}
