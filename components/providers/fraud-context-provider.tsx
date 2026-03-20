"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { toFraudHeaders } from "@/lib/hmrc/fraud-headers";

type FraudContextValue = {
  context: Record<string, string>;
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

async function fetchPublicIp() {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const json = await res.json();
    return json.ip as string;
  } catch {
    return "";
  }
}

export function FraudContextProvider({ children }: { children: React.ReactNode }) {
  const [context, setContext] = useState<Record<string, string>>({});

  useEffect(() => {
    const load = async () => {
      const publicIp = await fetchPublicIp();
      const browserPlugins = Array.from(navigator.plugins ?? []).map((plugin) => plugin.name).join(",");
      setContext({
        deviceId: getOrCreateDeviceId(),
        publicIp,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        browserPlugins,
        userAgent: navigator.userAgent,
        os: navigator.platform,
        screenWidth: String(window.screen.width),
        screenHeight: String(window.screen.height),
        screenScale: String(window.devicePixelRatio ?? 1),
        windowWidth: String(window.innerWidth),
        windowHeight: String(window.innerHeight),
      });
    };
    void load();
  }, []);

  const value = useMemo<FraudContextValue>(() => {
    return {
      context,
      getHeaders: () => toFraudHeaders(context),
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
