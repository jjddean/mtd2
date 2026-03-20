type FraudHeaderContext = Record<string, string | number | boolean | undefined | null>;

function encodeValue(value: unknown) {
  return encodeURIComponent(String(value ?? ""));
}

export function toFraudHeaders(context: FraudHeaderContext) {
  return {
    "Gov-Client-Connection-Method": "WEB_APP_VIA_SERVER",
    "Gov-Client-Device-ID": String(context.deviceId ?? ""),
    "Gov-Client-Public-IP": String(context.publicIp ?? ""),
    "Gov-Client-Timezone": String(context.timezone ?? "UTC"),
    "Gov-Client-Browser-Plugins": String(context.browserPlugins ?? ""),
    "Gov-Client-Screens": `width=${encodeValue(context.screenWidth)}&height=${encodeValue(context.screenHeight)}&scaling-factor=${encodeValue(context.screenScale)}`,
    "Gov-Client-Window-Size": `width=${encodeValue(context.windowWidth)}&height=${encodeValue(context.windowHeight)}`,
    "Gov-Client-Browser-JS-User-Agent": String(context.userAgent ?? ""),
    "Gov-Client-User-IDs": `os=${encodeValue(context.os ?? "web")}`,
    "Gov-Vendor-Version": `mtd-workspace=${encodeValue(process.env.npm_package_version ?? "0.1.0")}`,
    "Gov-Vendor-License-IDs": "mtd-workspace=community",
    "Gov-Vendor-Product-Name": "MTD Workspace",
  };
}
