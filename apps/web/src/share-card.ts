// Builds a shareable image of a check result. The card never contains the
// checked message, the link, phone numbers or the sender: only the risk level,
// a short summary, one tip and MirrorAI's name, so it is safe to post anywhere.
import type { AnalysisResult } from "@mirrorai/shared";
import { actionsFor, levelLabel, summaryFor } from "./copy";
import type { Lang } from "./i18n";
import { brandName } from "./brand";

export const SLOGAN: Record<Lang, string> = {
  ar: "قبل ما تضغط، تحقّق.",
  fr: "Avant de cliquer, vérifiez."
};

export const shareText: Record<Lang, {
  button: string;
  saved: string;
  failed: string;
  sharedNotice: string;
  caption: string;
  levelHeading: string;
  footer: string;
}> = {
  ar: {
    button: "شارك النتيجة كبطاقة",
    saved: "تم حفظ البطاقة في التنزيلات.",
    failed: "تعذر تجهيز البطاقة.",
    sharedNotice: "وصلنا المحتوى الذي شاركته من تطبيق آخر، وهذه نتيجة فحصه.",
    caption: "فحصت رسالة مشبوهة بـ درع القرار قبل ما نضغط. قبل ما تضغط، تحقّق.",
    levelHeading: "مستوى الخطر",
    footer: "درع القرار • من العش الرقمي | NestHive • nesthive.ma"
  },
  fr: {
    button: "Partager le résultat en image",
    saved: "Image enregistrée dans les téléchargements.",
    failed: "Impossible de préparer l’image.",
    sharedNotice: "Nous avons reçu le contenu partagé depuis une autre application ; voici le résultat.",
    caption: "J’ai vérifié un message suspect avec Bouclier Décision avant de cliquer. Avant de cliquer, vérifiez.",
    levelHeading: "Niveau de risque",
    footer: "Bouclier Décision • Un produit NestHive • nesthive.ma"
  }
};

export type CardBand = "high" | "caution" | "low";

export type ShareCardContent = {
  band: CardBand;
  levelHeading: string;
  level: string;
  summary: string;
  tip: string;
  slogan: string;
  footer: string;
};

export function bandFor(result: AnalysisResult): CardBand {
  if (result.signals.length === 0) return "low";
  if (result.risk_level === "CRITICAL" || result.risk_level === "HIGH") return "high";
  if (result.risk_level === "MODERATE") return "caution";
  return "low";
}

/** The text that goes on the card: nothing from the checked content itself. */
export function shareCardContent(result: AnalysisResult, lang: Lang): ShareCardContent {
  const actions = actionsFor(result, lang);
  return {
    band: bandFor(result),
    levelHeading: shareText[lang].levelHeading,
    level: levelLabel(result.signals.length === 0 ? "LOW" : result.risk_level, lang),
    summary: summaryFor(result, lang),
    tip: actions[0] ?? "",
    slogan: SLOGAN[lang],
    footer: shareText[lang].footer
  };
}

const BAND_COLORS: Record<CardBand, { bg: string; accent: string }> = {
  high: { bg: "#7f1d1d", accent: "#fecaca" },
  caution: { bg: "#78350f", accent: "#fde68a" },
  low: { bg: "#14532d", accent: "#bbf7d0" }
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the card (1080×1350) and returns it as a PNG data URL. Browser only. */
export function renderShareCard(card: ShareCardContent, lang: Lang): string {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  const rtl = lang === "ar";
  const font = rtl ? "'Noto Kufi Arabic', 'Cairo', Tahoma, sans-serif" : "system-ui, 'Segoe UI', Roboto, sans-serif";
  const colors = BAND_COLORS[card.band];

  ctx.fillStyle = "#0b1b33";
  ctx.fillRect(0, 0, W, H);
  ctx.direction = rtl ? "rtl" : "ltr";
  ctx.textAlign = "center";

  // Brand
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 64px ${font}`;
  ctx.fillText(brandName[lang], W / 2, 130);
  ctx.fillStyle = "#93c5fd";
  ctx.font = `600 40px ${font}`;
  ctx.fillText(card.slogan, W / 2, 195);

  // Level band
  ctx.fillStyle = colors.bg;
  ctx.beginPath();
  ctx.roundRect(80, 260, W - 160, 300, 40);
  ctx.fill();
  ctx.fillStyle = colors.accent;
  ctx.font = `600 40px ${font}`;
  ctx.fillText(card.levelHeading, W / 2, 345);
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 96px ${font}`;
  ctx.fillText(card.level, W / 2, 470);

  // Summary
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `500 42px ${font}`;
  let y = 660;
  for (const line of wrapLines(ctx, card.summary, W - 200).slice(0, 5)) {
    ctx.fillText(line, W / 2, y);
    y += 64;
  }

  // Tip
  if (card.tip) {
    y += 30;
    ctx.fillStyle = "#fbbf24";
    ctx.font = `700 40px ${font}`;
    for (const line of wrapLines(ctx, `✓ ${card.tip}`, W - 200).slice(0, 4)) {
      ctx.fillText(line, W / 2, y);
      y += 60;
    }
  }

  // Footer
  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 34px ${font}`;
  ctx.fillText(card.footer, W / 2, H - 70);

  return canvas.toDataURL("image/png");
}

type NativeShare = { shareImage?: (base64Png: string, text: string) => void };

/** Shares the card through Android's share sheet, the Web Share API, or a download. */
export async function shareResultCard(result: AnalysisResult, lang: Lang): Promise<"shared" | "saved"> {
  const dataUrl = renderShareCard(shareCardContent(result, lang), lang);
  const caption = shareText[lang].caption;
  const native = (globalThis as unknown as { MirrorShare?: NativeShare }).MirrorShare;
  if (native?.shareImage) {
    native.shareImage(dataUrl.split(",")[1] ?? "", caption);
    return "shared";
  }

  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], "adir-result.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], text: caption });
    return "shared";
  }

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = "adir-result.png";
  a.click();
  return "saved";
}
