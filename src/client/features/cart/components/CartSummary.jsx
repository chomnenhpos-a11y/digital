import { useTranslation } from "react-i18next";
import { useShopCurrency } from "../../../../hooks/useShopCurrency";

export default function CartSummary({
  cartTotal,
  deliveryFee = 0,
  grandTotal,
  hasItems,
}) {
  const { t } = useTranslation();
  const { formatDual } = useShopCurrency();

  const subtotalFmt = formatDual(cartTotal);
  const deliveryFmt = formatDual(deliveryFee);
  const grandTotalFmt = formatDual(grandTotal);

  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between items-baseline text-slate-600">
        <span>{t("cart.subtotal")}</span>

        <span className="text-right">
          <span>{subtotalFmt.primary}</span>
          {subtotalFmt.secondary && (
            <span className="ml-1.5 text-xs text-slate-400">
              ({subtotalFmt.secondary})
            </span>
          )}
        </span>
      </div>

      {hasItems && deliveryFee > 0 && (
        <div className="flex justify-between items-baseline text-slate-600">
          <span>{t("cart.deliveryFee")}</span>

          <span className="text-right">
            <span>{deliveryFmt.primary}</span>
            {deliveryFmt.secondary && (
              <span className="ml-1.5 text-xs text-slate-400">
                ({deliveryFmt.secondary})
              </span>
            )}
          </span>
        </div>
      )}

      <div className="flex justify-between items-baseline pt-3 border-t border-slate-100 text-base font-bold text-red-700">
        <span>
          {deliveryFee > 0 ? t("cart.grandTotal") : t("cart.total")}
        </span>

        <div className="text-right">
          <div>{grandTotalFmt.primary}</div>
          {grandTotalFmt.secondary && (
            <div className="text-xs font-semibold text-slate-500">
              {grandTotalFmt.secondary}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
