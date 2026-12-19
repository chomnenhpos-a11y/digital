import { useContext, createContext, useState } from "react";

export const DEFAULT_PRICE_RANGE = { min: "", max: "" };

export function normalizePriceRange(range) {
  if (!range || typeof range !== "object") {
    return DEFAULT_PRICE_RANGE;
  }
  return {
    min: range.min === null || range.min === undefined ? "" : String(range.min).trim(),
    max: range.max === null || range.max === undefined ? "" : String(range.max).trim(),
  };
}

export function isPriceRangeActive(range) {
  const normalized = normalizePriceRange(range);
  return normalized.min !== "" || normalized.max !== "";
}

export function matchesPriceRange(price, range) {
  const normalized = normalizePriceRange(range);
  if (normalized.min === "" && normalized.max === "") {
    return true;
  }

  const numPrice = Number(price) || 0;
  const minVal = normalized.min !== "" ? Number(normalized.min) : null;
  const maxVal = normalized.max !== "" ? Number(normalized.max) : null;

  if (minVal !== null && Number.isFinite(minVal) && numPrice < minVal) {
    return false;
  }
  if (maxVal !== null && Number.isFinite(maxVal) && numPrice > maxVal) {
    return false;
  }
  return true;
}

const SearchContext = createContext();

export function SearchProvider({ children }) {
  const [searchItem, setSearchItem] = useState("");
  const [priceRange, setPriceRange] = useState(DEFAULT_PRICE_RANGE);

  return (
    <SearchContext.Provider
      value={{ searchItem, setSearchItem, priceRange, setPriceRange }}
    >
      {children}
    </SearchContext.Provider>
  );
}

export function useSearch() {
  return useContext(SearchContext);
}
