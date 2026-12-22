// Receives text shared to MirrorAI from other Android apps (WhatsApp, Facebook,
// SMS…) through the system share sheet. The native MainActivity hands the text
// to the page as `window.__mirrorShared` and fires a "mirrorai-shared" event.
// MirrorAI never reads other apps' messages: only what the user chooses to share.

export const SHARE_EVENT = "mirrorai-shared";
export const MAX_SHARED_CHARS = 5000;

export type ShareTarget = EventTarget & { __mirrorShared?: string };

const defaultTarget = (): ShareTarget => globalThis as unknown as ShareTarget;

const URL_RE = /\bhttps?:\/\/[^\s<>"'«»]+/i;
const BARE_DOMAIN_RE = /\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}(?:\/[^\s<>"'«»]*)?/i;

/** Splits shared text into the message box and the link box. */
export function splitShared(raw: string): { content: string; url: string } {
  const text = raw.replace(/\r\n/g, "\n").trim().slice(0, MAX_SHARED_CHARS);
  if (!text) return { content: "", url: "" };

  const match = URL_RE.exec(text);
  let url = match ? match[0] : "";
  url = url.replace(/[.,;:!?)\]}،؛]+$/u, "");

  // A share that is only a link (with no other words) goes to the link box alone.
  const rest = match ? text.replace(match[0], "") : text;
  if (url && rest.trim() === "") {
    return { content: "", url };
  }
  if (!url && /^\S+$/.test(text) && BARE_DOMAIN_RE.test(text)) {
    return { content: "", url: text };
  }
  return { content: text, url };
}

/** Returns and clears text shared before the app was ready, if any. */
export function consumePendingShare(target: ShareTarget = defaultTarget()): string | null {
  const value = target.__mirrorShared;
  if (typeof value !== "string" || value.trim() === "") return null;
  delete target.__mirrorShared;
  return value;
}

/** Calls `onText` for text shared now or while the app is open. Returns an unsubscribe. */
export function listenForShares(onText: (text: string) => void, target: ShareTarget = defaultTarget()): () => void {
  const deliver = () => {
    const text = consumePendingShare(target);
    if (text) onText(text);
  };
  deliver();
  target.addEventListener(SHARE_EVENT, deliver);
  return () => target.removeEventListener(SHARE_EVENT, deliver);
}
