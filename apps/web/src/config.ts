const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

export const apiBaseUrl = rawApiBaseUrl ? rawApiBaseUrl.replace(/\/$/, "") : "";

// On-device analysis is the default: the message never leaves the device and the
// site keeps working without a server. The remote API is used only when it is
// explicitly enabled (VITE_ANALYSIS_MODE=api) and its address is configured.
export const analysisMode: "local" | "api" =
  import.meta.env.VITE_ANALYSIS_MODE === "api" && apiBaseUrl ? "api" : "local";
