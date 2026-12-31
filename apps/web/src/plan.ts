import type { Lang } from "./i18n";

/**
 * Free and Pro plans (MIRROR-ADR-002).
 *
 * - Free: a daily allowance of message checks. When it runs out, safety guidance
 *   stays visible; only the automated assessment pauses until the next day.
 * - Shield self-checks, the link check, lessons, the quiz and the verification
 *   guide are free on every plan.
 * - Pro: no daily limit. There is no in-app payment yet: Pro opens only through
 *   one free trial. The paid subscription will go through Google Play Billing
 *   once the app is published there; nothing is sold before that.
 */
export const FREE_DAILY_CHECKS = 5;
export const TRIAL_DAYS = 7;
const KEY = "mirrorai.plan.v1";
const DAY_MS = 86_400_000;

export type PlanState = {
  plan: "free" | "trial" | "paid";
  trialUsed: boolean;
  trialEnd: number;
  day: string;
  used: number;
};

export type PlanStore = { get(key: string): string | null; set(key: string, value: string): void };

const browserStore: PlanStore = {
  get: (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // storage unavailable: the plan simply resets next visit
    }
  }
};

export const dayKey = (now: number) => new Date(now).toISOString().slice(0, 10);

export function loadPlan(now = Date.now(), store: PlanStore = browserStore): PlanState {
  const base: PlanState = { plan: "free", trialUsed: false, trialEnd: 0, day: dayKey(now), used: 0 };
  let saved: Partial<PlanState> = {};
  try {
    saved = JSON.parse(store.get(KEY) ?? "{}") as Partial<PlanState>;
  } catch {
    saved = {};
  }
  const state = { ...base, ...saved };
  if (state.day !== dayKey(now)) return { ...state, day: dayKey(now), used: 0 };
  return state;
}

function savePlan(state: PlanState, store: PlanStore): PlanState {
  store.set(KEY, JSON.stringify(state));
  return state;
}

export const isPro = (s: PlanState, now = Date.now()) => s.plan === "paid" || (s.plan === "trial" && now < s.trialEnd);

export const trialDaysLeft = (s: PlanState, now = Date.now()) => Math.max(0, Math.ceil((s.trialEnd - now) / DAY_MS));

export const checksLeft = (s: PlanState, now = Date.now()) =>
  isPro(s, now) ? Number.POSITIVE_INFINITY : Math.max(0, FREE_DAILY_CHECKS - (s.day === dayKey(now) ? s.used : 0));

export const canCheck = (s: PlanState, now = Date.now()) => checksLeft(s, now) > 0;

export function recordCheck(s: PlanState, now = Date.now(), store: PlanStore = browserStore): PlanState {
  if (isPro(s, now)) return s;
  const used = s.day === dayKey(now) ? s.used : 0;
  return savePlan({ ...s, day: dayKey(now), used: used + 1 }, store);
}

export function startTrial(s: PlanState, now = Date.now(), store: PlanStore = browserStore): PlanState {
  if (s.trialUsed) return s;
  return savePlan({ ...s, plan: "trial", trialUsed: true, trialEnd: now + TRIAL_DAYS * DAY_MS }, store);
}

export const planText: Record<
  Lang,
  {
    free: string;
    left: (n: number) => string;
    seePro: string;
    trial: (n: number) => string;
    paid: string;
    title: string;
    freeList: string[];
    proList: string[];
    start: (n: number) => string;
    soon: string;
    note: string;
    used: string;
    close: string;
    limitTitle: string;
    limitText: string;
    limitTips: string[];
  }
> = {
  ar: {
    free: "الخطة المجانية",
    left: (n) => `بقي لك ${n} من ${FREE_DAILY_CHECKS} فحوص اليوم`,
    seePro: "اكتشف Pro",
    trial: (n) => `تجربة Pro المجانية · الأيام المتبقية: ${n}`,
    paid: "درع القرار Pro مفعّل",
    title: "درع القرار Pro",
    freeList: [`${FREE_DAILY_CHECKS} فحوص للرسائل يومياً`, "فحص الروابط وفحوص الحماية الذاتية", "الدروس والاختبار ودليل التحقق", "كل نصائح السلامة"],
    proList: ["فحوص الرسائل بلا حد يومي", "كل مزايا المجانية"],
    start: (n) => `ابدأ تجربة مجانية ${n} أيام`,
    soon: "الاشتراك عبر Google Play · قريباً",
    note: "لا يُطلب منك أي دفع الآن. سيتوفر الاشتراك عند صدور التطبيق على Google Play. نصائح السلامة مجانية دائماً.",
    used: "استعملت تجربتك المجانية. ",
    close: "إغلاق",
    limitTitle: "انتهت فحوصك المجانية لهذا اليوم",
    limitText: "تعود الفحوص غداً. وإلى ذلك الحين، هذه خطوات تحميك الآن:",
    limitTips: [
      "لا تضغط على أي رابط ولا ترسل أي رمز أو كلمة سر.",
      "تواصل مع الجهة المعنية من رقمها أو موقعها الرسمي، لا من الرسالة نفسها.",
      "خذ وقتك: الاستعجال والتهديد علامتا احتيال.",
      "استعمل «الحماية» لفحص الرابط، فهو مجاني دائماً."
    ]
  },
  fr: {
    free: "Offre gratuite",
    left: (n) => `Il vous reste ${n} analyses sur ${FREE_DAILY_CHECKS} aujourd'hui`,
    seePro: "Découvrir Pro",
    trial: (n) => `Essai Pro gratuit · ${n} jours restants`,
    paid: "Bouclier Décision Pro actif",
    title: "Bouclier Décision Pro",
    freeList: [`${FREE_DAILY_CHECKS} analyses de messages par jour`, "Vérification des liens et auto-contrôles", "Leçons, quiz et guide de vérification", "Tous les conseils de sécurité"],
    proList: ["Analyses de messages sans limite quotidienne", "Tout le contenu gratuit"],
    start: (n) => `Essai gratuit de ${n} jours`,
    soon: "Abonnement via Google Play · bientôt",
    note: "Aucun paiement maintenant. L'abonnement sera disponible à la sortie sur Google Play. Les conseils de sécurité restent toujours gratuits.",
    used: "Vous avez déjà utilisé votre essai. ",
    close: "Fermer",
    limitTitle: "Vos analyses gratuites du jour sont épuisées",
    limitText: "Elles reviennent demain. En attendant, voici ce qui vous protège tout de suite :",
    limitTips: [
      "Ne cliquez sur aucun lien et n'envoyez aucun code ni mot de passe.",
      "Contactez l'organisme via son numéro ou son site officiel, pas via le message.",
      "Prenez votre temps : l'urgence et la menace sont des signes d'arnaque.",
      "Utilisez « Protection » pour vérifier le lien, c'est toujours gratuit."
    ]
  }
};
