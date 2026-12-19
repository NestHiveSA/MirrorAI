import { officialInstitutions } from "@mirrorai/knowledge";
import type { AnalysisResult } from "@mirrorai/shared";
import type { Lang } from "./i18n";

// On-device text extraction for screenshots of ads, offers and news.
// The image never leaves the device: Tesseract runs in a browser worker and
// only downloads its own code and language files from the CDN.
const TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

type TesseractLogger = { status: string; progress: number };
type TesseractGlobal = {
  recognize: (
    image: Blob,
    langs: string,
    options: { logger: (message: TesseractLogger) => void }
  ) => Promise<{ data: { text: string } }>;
};

let loader: Promise<TesseractGlobal> | null = null;

function loadTesseract(): Promise<TesseractGlobal> {
  const existing = (window as unknown as { Tesseract?: TesseractGlobal }).Tesseract;
  if (existing) return Promise.resolve(existing);

  loader ??= new Promise<TesseractGlobal>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TESSERACT_URL;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      const loaded = (window as unknown as { Tesseract?: TesseractGlobal }).Tesseract;
      if (loaded) resolve(loaded);
      else reject(new Error("Text reader did not load."));
    };
    script.onerror = () => {
      loader = null;
      reject(new Error("Text reader could not be downloaded."));
    };
    document.head.appendChild(script);
  });

  return loader;
}

export class ImageTooLargeError extends Error {}

export async function extractTextFromImage(file: Blob, onProgress?: (percent: number) => void): Promise<string> {
  if (file.size > MAX_IMAGE_BYTES) throw new ImageTooLargeError("Image is too large.");

  const tesseract = await loadTesseract();
  const { data } = await tesseract.recognize(file, "ara+fra+eng", {
    logger: (message) => {
      if (message.status === "recognizing text") onProgress?.(Math.round(message.progress * 100));
    }
  });

  return cleanExtractedText(data.text);
}

export function cleanExtractedText(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 1)
    .join("\n");
}

export type CheckStep = { id: string; text: string; url?: string; linkLabel?: string };

const JOB_SIGNALS = new Set(["SIG-024", "SIG-025", "SIG-026"]);
const NEWS_SIGNALS = new Set(["SIG-020", "SIG-021", "SIG-022", "SIG-023"]);

const steps = {
  ar: {
    company: "ابحث عن الاسم الكامل للشركة ورقم سجلها التجاري (RC أو ICE) في سجل المكتب المغربي للملكية الصناعية والتجارية.",
    jobs: "قارن العرض بالعروض الرسمية على موقع ANAPEC، ولا تدفع أي رسوم قبل أن تبدأ العمل.",
    official: (name: string) => `النص يذكر «${name}». ادخل بنفسك إلى موقعها الرسمي ولا تعتمد على رابط أو رقم من الإعلان.`,
    news: "ابحث عن الخبر نفسه في مصدر إخباري معروف أو في الموقع الرسمي للجهة المعنية قبل أن تصدّقه أو تشاركه.",
    noTrace: "إذا لم تجد أي أثر للجهة، فهذا لا يعني بالضرورة أنها احتيال، لكنه سبب كافٍ لعدم الدفع أو إرسال وثائقك.",
    report: "إذا تأكدت أنه احتيال، احتفظ بالأدلة وبلّغ على منصة «إبلاغ».",
    open: "فتح الموقع"
  },
  fr: {
    company: "Cherchez le nom complet de l’entreprise et son numéro RC ou ICE dans le registre de l’OMPIC.",
    jobs: "Comparez avec les offres officielles de l’ANAPEC, et ne payez aucun frais avant de commencer à travailler.",
    official: (name: string) => `Le texte cite « ${name} ». Allez vous-même sur son site officiel, sans utiliser un lien ou un numéro de l’annonce.`,
    news: "Cherchez la même information dans un média connu ou sur le site officiel de l’organisme concerné avant d’y croire ou de la partager.",
    noTrace: "Ne trouver aucune trace ne prouve pas une arnaque, mais c’est une raison suffisante pour ne rien payer ni envoyer vos documents.",
    report: "Si l’arnaque est confirmée, gardez les preuves et signalez-la sur la plateforme « E-Blagh ».",
    open: "Ouvrir le site"
  }
} as const;

// Deterministic verification guide: points the user to official sources instead
// of judging any named company. It never states that a company is a fraud.
export function verificationSteps(text: string, result: AnalysisResult | null, lang: Lang): CheckStep[] {
  const copy = steps[lang];
  const lower = text.toLowerCase();
  const ids = new Set(result?.signals.map((signal) => signal.signal_id) ?? []);
  const list: CheckStep[] = [];

  const mentioned = officialInstitutions.filter(
    (institution) =>
      lower.includes(institution.name.toLowerCase()) ||
      institution.hostTokens.some((token) => token.length > 3 && new RegExp(`\\b${token}\\b`, "i").test(lower))
  );

  if ([...ids].some((id) => JOB_SIGNALS.has(id)) || /توظيف|وظيف|عمل|emploi|recrut/i.test(text)) {
    list.push({ id: "company", text: copy.company, url: "https://www.ompic.ma", linkLabel: "OMPIC" });
    list.push({ id: "jobs", text: copy.jobs, url: "https://www.anapec.org", linkLabel: "ANAPEC" });
  }

  for (const institution of mentioned.slice(0, 3)) {
    const domain = institution.domains[0];
    if (!domain) continue;
    list.push({
      id: `official-${domain}`,
      text: copy.official(institution.name),
      url: `https://${domain}`,
      linkLabel: domain
    });
  }

  if ([...ids].some((id) => NEWS_SIGNALS.has(id))) {
    list.push({ id: "news", text: copy.news });
  }

  if (list.length > 0) list.push({ id: "no-trace", text: copy.noTrace });
  list.push({ id: "report", text: copy.report, url: "https://www.e-blagh.ma", linkLabel: "e-blagh.ma" });

  return list.map((step) => (step.url && !step.linkLabel ? { ...step, linkLabel: copy.open } : step));
}
