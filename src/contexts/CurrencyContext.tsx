import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type CurrencyCode = "USD" | "RUB" | "KZT" | "PKR";

interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "RUB", symbol: "₽", name: "Russian Ruble" },
  { code: "KZT", symbol: "₸", name: "Kazakhstani Tenge" },
  { code: "PKR", symbol: "Rs", name: "Pakistani Rupee" },
];

interface CurrencyContextType {
  currency: CurrencyInfo;
  setCurrencyCode: (code: CurrencyCode) => void;
  formatPrice: (amount: number) => string;
  formatPriceWithCurrency: (amount: number, currencyCode?: string) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currencyCode, setCurrencyCodeState] = useState<CurrencyCode>(() => {
    return (localStorage.getItem("preferredCurrency") as CurrencyCode) || "USD";
  });

  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const setCurrencyCode = (code: CurrencyCode) => {
    setCurrencyCodeState(code);
    localStorage.setItem("preferredCurrency", code);
  };

  const formatPrice = (amount: number) => {
    return `${currency.symbol}${amount.toFixed(2)}`;
  };

  const formatPriceWithCurrency = (amount: number, currencyCode?: string) => {
    if (currencyCode) {
      const savedCurrency = CURRENCIES.find((c) => c.code === currencyCode);
      if (savedCurrency) {
        return `${savedCurrency.symbol}${amount.toFixed(2)}`;
      }
    }
    return `${currency.symbol}${amount.toFixed(2)}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrencyCode, formatPrice, formatPriceWithCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
}
