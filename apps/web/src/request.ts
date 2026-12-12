export function buildRequestBody(content: string, url: string) {
  const trimmedContent = content.trim();
  const trimmedUrl = url.trim();

  if (!trimmedContent && trimmedUrl) {
    return { input_type: "INPUT-URL" as const, url: trimmedUrl };
  }

  return trimmedUrl
    ? { input_type: "INPUT-MIXED" as const, content: trimmedContent, url: trimmedUrl }
    : { input_type: "INPUT-TEXT" as const, content: trimmedContent };
}
