import React from 'react'
import { useShopCurrency } from '../../../../hooks/useShopCurrency'

export default function ProductPrice({ price, oldPrice }) {
  const { formatDual, formatPrimary } = useShopCurrency()
  const currentPrice = Number(price || 0)
  const originalPrice = oldPrice ? Number(oldPrice) : null
  const { primary, secondary } = formatDual(currentPrice)

  return (
    <div className="flex flex-col mt-1">
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className="text-red-700 font-bold text-base sm:text-lg leading-tight">
          {primary}
        </span>
        {originalPrice && originalPrice > currentPrice && (
          <span className="text-slate-400 text-xs sm:text-sm line-through">
            {formatPrimary(originalPrice)}
          </span>
        )}
      </div>
      {secondary && (
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
          {secondary}
        </span>
      )}
    </div>
  )
}
