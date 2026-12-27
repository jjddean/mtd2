"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { toBrowserHeaders, type BrowserContext } from "@/lib/hmrc/fraud-headers";

type FraudContextValue = {
  context: BrowserContext | null;
  getHeaders: () => Record<string, string>;
};

const FraudContext = createContext<FraudContextValue | null>(null);

function getOrCreateDeviceId() {
  const key = "mtd-device-id";
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const next = crypto.randomUUID();
  localStorage.setItem(key, next);
  return next;
}

export function FraudContextProvider({ children }: { children: React.ReactNode }) {
  const [context, setContext] = useState<BrowserContext | null>(null);

  // Device values HMRC requires from the browser; the server adds IPs, user and vendor headers.
  useEffect(() => {
    const read = (): BrowserContext => ({
      deviceId: getOrCreateDeviceId(),
      userAgent: navigator.userAgent,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      screenScale: window.devicePixelRatio || 1,
      colourDepth: window.screen.colorDepth,
      windowWidth: window.innerWidth,
      windowHeight: window.innerHeight,
      utcOffsetMinutes: -new Date().getTimezoneOffset(),
    });
    setContext(read());
    const onResize = () => setContext(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const value = useMemo<FraudContextValue>(() => {
    return {
      context,
      getHeaders: () => (context ? toBrowserHeaders(context) : {}),
    };
  }, [context]);

  return <FraudContext.Provider value={value}>{children}</FraudContext.Provider>;
}

export function useFraudHeaders() {
  const ctx = useContext(FraudContext);
  if (!ctx) {
    throw new Error("useFraudHeaders must be used inside FraudContextProvider");
  }
  return ctx;
}
