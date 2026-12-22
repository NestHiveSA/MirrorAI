import { officialInstitutions, riskCategories } from "@mirrorai/knowledge";
import {
  AnalysisResultSchema,
  type AnalysisRequest,
  type AnalysisResult,
  type Confidence,
  type DetectedSignal,
  type RecommendedAction,
  type RiskLevel
} from "@mirrorai/shared";

export const RISK_ENGINE_VERSION = "risk-v0.3-job-offers";

const directRequestPattern =
  /(send|share|provide|confirm|update|verify|click|pay|transfer|reply|enter|open|download|submit|أرسل|شارك|زود|أكد|حدّث|حدث|اضغط|انقر|ادفع|حوّل|حول|أدخل|افتح|نزّل|حمل|قم|تأكيد|تحديث|المرجو|يرجى|الرجاء|صيفط|سيفط|صافط|عطيني|عطيه|عطينا|دخّل|كليكي|كليك|ضغط|خلّص|خلص|حوّل ليا|envoie|envoyez|partagez|cliquez|clique|appuyez|payez|réglez|confirmez|saisissez|entrez|communiquez|transférez|veuillez|\bsift\b|\bsifet\b|\b3tini\b|\bdkhel\b|\bkhlass\b|\bcliki\b)/i;

// Job-offer context: used to scope recruitment-scam rules so that fee or visa
// wording elsewhere (parcels, banks) is judged by the existing rules instead.
const jobOfferContextPattern =
  /(توظيف|وظيفة|وظائف|فرصة عمل|فرص عمل|فرص شغل|عقد عمل|عقد شغل|عروض عمل|مطلوب (عمال|عاملات|موظفين|موظفات|سائق|سائقين|حراس|حارس)|نقلبو على (خدامين|عمال)|خدامين|recrutement|recrute|offre d.emploi|offres d.emploi|contrat de travail|embauche|poste à pourvoir|job offer|we are hiring|hiring now|vacanc(y|ies)|work contract|work permit)/i;

const protectiveContextPattern =
  /(do not|don't|never share|security warning|awareness|avoid|احذر|تحذير|تنبيه|لا تشارك|لا ترسل|لا تضغط|لا تحول|لا تحوّل|لا تدخل|لا تُدخل|نصيحة أمنية|ما تصيفطش|ماتصيفطش|ما تعطيش|ماتعطيش|ما تضغطش|ماتضغطش|ما تكليكيش|رد البال|ردو البال|ne (partagez|communiquez|donnez|envoyez|cliquez) jamais|ne jamais (partager|communiquer|donner|cliquer)|n'envoyez jamais|ne cliquez pas|conseil de sécurité|alerte de sécurité)/i;

type RuleDefinition = {
  signal: Omit<DetectedSignal, "evidence">;
  // Match the message text only: a name that appears only inside a URL is judged by the URL checks.
  contentOnly?: boolean;
  evidence: string;
  patterns: RegExp[];
  categoryIds: RiskCategoryId[];
  // At least one of these must also match before the rule fires.
  requiresContext?: RegExp;
  requiresDirectRequest?: boolean;
  skipInProtectiveContext?: boolean;
};

type RiskCategoryId = (typeof riskCategories)[number]["risk_id"];

const textRules: RuleDefinition[] = [
  {
    signal: {
      signal_id: "SIG-001",
      severity: 4,
      confidence: "HIGH",
      source: "RULE",
      explanation: "Urgency reduces the user's time to verify a risky request."
    },
    evidence: "Urgent or deadline-driven language was detected.",
    patterns: [/urgent|immediately|right now|asap|expire|suspend|last chance/i, /عاجل|فورًا|فورا|الآن|حالًا|خلال ساعة|خلال \d+ ?(ساعة|ساعات|دقيقة|دقائق|يوم|أيام)|في أقرب وقت|سيتم إيقاف|سيتم تعليق|سيتم توقيف|سينتهي/i, /دغيا|دابا دابا|ف الحين|فالحين|قبل ما يفوت|غادي يتوقف|غيتوقف|غادي يتسد|غيتسد|غادي يتبلوكا|غيتبلوكا/i, /immédiatement|maintenant|dans les 24 ?h|dernier délai|dernière chance|sera (suspendu|bloqué|désactivé|fermé)|\bdghya\b|daba daba/i],
    categoryIds: ["RISK-005", "RISK-004"]
  },
  {
    signal: {
      signal_id: "SIG-003",
      severity: 4,
      confidence: "HIGH",
      source: "RULE",
      explanation: "Requests for sensitive personal or account data can expose the user to fraud or takeover."
    },
    evidence: "A request for sensitive information was detected.",
    patterns: [/national id|id number|bank account|card number|cvv|personal information/i, /رقم الهوية|معلومات شخصية|رقم الحساب|رقم البطاقة|الرقم السري|رقم بطاقتك|رقم حسابك|معلوماتك|بياناتك|معلومات حسابك|معلومات بطاقتك|بطاقتك البنكية|البطاقة الوطنية|تاريخ الانتهاء/i, /لاكارط|الكود السري|لاكارط ناسيونال|المعلومات ديالك|رقم الكارط/i, /numéro de (carte|compte)|code secret|coordonnées bancaires|informations personnelles|\brib\b|\bcin\b|date d.expiration/i],
    categoryIds: ["RISK-006", "RISK-001"],
    requiresDirectRequest: true,
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-004",
      severity: 4,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Unexpected payment requests are a common scam indicator."
    },
    evidence: "The content asks for money, a transfer, or payment action.",
    patterns: [/wire|transfer|payment|invoice|wallet|gift card|crypto/i, /حوّل|حول|ادفع|دفع|رسوم|بطاقة هدية|محفظة|عملة رقمية/i, /خلّص|خلص|الفلوس|وفا كاش|كاش بلوس|درهم/i, /paiement|payez|frais|virement|régler|transfert|carte cadeau|wafacash|cash plus|\d+ ?(dh|mad)\b/i],
    categoryIds: ["RISK-007", "RISK-002"],
    requiresDirectRequest: true,
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-005",
      severity: 3,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Unexpected prizes and rewards are often used to lure users into scam flows."
    },
    evidence: "The content promises a prize, reward, or unrealistic gain.",
    patterns: [/won|winner|free money|bonus|prize|reward/i, /ربحت|فزت|جائزة|مكافأة|هدية مجانية/i, /ربحتي|ربحتى|كادو|تربح/i, /gagné|gagnant|félicitations|cadeau|gratuit|tirage au sort/i],
    categoryIds: ["RISK-009", "RISK-002"],
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-006",
      severity: 4,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Claimed institutional identity combined with a risky request can indicate impersonation."
    },
    evidence: "The message claims to represent a trusted institution or support team.",
    patterns: [/bank|support team|security team|official account|government|delivery company/i, /البنك|خدمة العملاء|الدعم الفني|فريق الأمان|جهة حكومية|شركة الشحن/i, /التجاري وفا|البنك الشعبي|بريد المغرب|بريد بنك|أمانة|اتصالات المغرب|إنوي|انوي|أورونج|الضرائب|الضمان الاجتماعي|الجمارك|جوميا|البانكة/i, /banque|service client|la poste|barid|amana|attijari|bank of africa|bmce|\bcih\b|maroc telecom|\biam\b|inwi|orange maroc|\bcnss\b|\bdgi\b|impôts|douane|jumia/i],
    categoryIds: ["RISK-003", "RISK-004"],
    contentOnly: true,
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-008",
      severity: 3,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Secrecy requests can be used to isolate the user from trusted verification."
    },
    evidence: "The message asks the user to keep the interaction secret.",
    patterns: [/keep this secret|don't tell anyone|private only/i, /لا تخبر أحد|ابقه سرًا|سري للغاية/i, /ما تقول لحتى واحد|ماتقول لحد|ما تقولها لحد|بيني وبينك/i, /ne (le )?dites à personne|gardez (ça|cela|le) secret|strictement confidentiel/i],
    categoryIds: ["RISK-004", "RISK-002"],
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-010",
      severity: 3,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Fear or panic language is often used to push quick decisions."
    },
    evidence: "Fear-driven or emotionally pressuring language was detected.",
    patterns: [/your account will be closed|legal action|final notice|breach/i, /سيتم إغلاق حسابك|إجراء قانوني|إنذار نهائي|اختراق|تم تعليق حسابك|تعليق حسابك|تجميد حسابك|توقيف حسابك|حسابك موقوف|حسابك معلق/i, /غادي يتسد ليك|غيتسد ليك|الحساب ديالك غي|بلوكاج|غادي تخلص غرامة/i, /votre compte (sera|a été) (fermé|bloqué|suspendu)|poursuites|dernier avertissement|amende|piraté/i],
    categoryIds: ["RISK-010", "RISK-004"]
  },
  {
    signal: {
      signal_id: "SIG-013",
      severity: 5,
      confidence: "HIGH",
      source: "RULE",
      explanation: "Credential requests are strongly associated with phishing and account compromise."
    },
    evidence: "The content asks for login credentials or a password.",
    patterns: [/password|username|login details|sign in information/i, /كلمة المرور|اسم المستخدم|بيانات الدخول|تسجيل الدخول/i, /كلمة السر|الباسوورد|الباسورد|المودباس/i, /mot de passe|identifiants?|code d.accès/i],
    categoryIds: ["RISK-001", "RISK-006"],
    requiresDirectRequest: true,
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-014",
      severity: 5,
      confidence: "HIGH",
      source: "RULE",
      explanation: "Requests for one-time verification codes are strongly linked to account takeover attempts."
    },
    evidence: "The content asks for a verification code or OTP.",
    patterns: [/otp|verification code|one[- ]time code|security code/i, /رمز التحقق|رمز التأكيد|رمز الدخول|كود التحقق/i, /الكود|الكود اللي جاك|الرمز اللي وصلك/i, /code de (vérification|confirmation|sécurité)|code (reçu|sms)|\bcode\b/i],
    categoryIds: ["RISK-001", "RISK-006", "RISK-004"],
    requiresDirectRequest: true,
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-020",
      severity: 2,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Claims attributed to unnamed sources need independent verification before they are trusted or shared."
    },
    evidence: "The content attributes information to unnamed or unverifiable sources.",
    patterns: [/sources say|insider sources|according to sources|reliable source/i, /مصادر مطلع(ة|ين)?|مصادر خاصة|مصدر موثوق|حسب مصادر|تشير مصادر|أفادت مصادر|معلومات متداولة|قالو لي|كيقولو بلي|سمعت بلي/i, /selon (des|nos) sources|sources (sûres|bien informées)|source fiable|il paraît que|on dit que/i],
    categoryIds: ["RISK-011"]
  },
  {
    signal: {
      signal_id: "SIG-021",
      severity: 2,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Pressure to share quickly is a common way to spread content before anyone checks it."
    },
    evidence: "The content pushes the reader to share or forward it quickly.",
    patterns: [/share before (it'?s )?deleted|share with everyone|forward to all/i, /انشر قبل الحذف|شارك بسرعة|شارك مع الجميع|شارك مع أصدقائك|أرسل للجميع|انشر الآن|قبل حذف الخبر|لا تدعهم يخفون الحقيقة|بارطاجي|پارطاجي|نشرو قبل ما يتمسح|صيفطها لكاع/i, /partagez (avant|vite|à tous|au maximum)|faites tourner|avant (qu'il|que ce soit) supprimé/i],
    categoryIds: ["RISK-011", "RISK-004"],
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-022",
      severity: 2,
      confidence: "LOW",
      source: "RULE",
      explanation: "Shocking or sensational wording is used to grab attention and can reduce careful reading."
    },
    evidence: "Sensational or shocking wording was detected.",
    patterns: [/shocking|you won'?t believe|they don'?t want you to know/i, /خبر صادم|لن تصدق|مفاجأة كبرى|الحقيقة التي لا يريدونك أن تعرفها|فضيحة كبرى|ما غاديش تصدق|فضيحة/i, /choquant|vous n'allez pas (le )?croire|scandale|ce qu'on vous cache/i],
    categoryIds: ["RISK-011", "RISK-010"]
  },
  {
    signal: {
      signal_id: "SIG-023",
      severity: 2,
      confidence: "LOW",
      source: "RULE",
      explanation: "Absolute certainty without a clear source is a reason to check before believing or sharing."
    },
    evidence: "The content claims absolute certainty without a verifiable source.",
    patterns: [/100% (true|confirmed)|no doubt|undeniable/i, /مؤكد ?100%|مؤكد بنسبة ?100%|الخبر مؤكد|بدون شك|لا شك|الحقيقة المطلقة|لا يمكن إنكار|ثبت نهائي(اً|ا|ًا)?|مضمونة 100|مية فالمية/i, /(vrai|confirmé|garanti) (à )?100 ?%|sans aucun doute|c'est prouvé/i],
    categoryIds: ["RISK-011"]
  },
  {
    signal: {
      signal_id: "SIG-024",
      severity: 5,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "Asking job seekers to pay before they start work is a hallmark of recruitment scams; genuine employers pay their staff, not the reverse."
    },
    evidence: "A job offer asks the applicant to pay a registration, file, training, medical, transport or visa fee.",
    patterns: [
      /(رسوم|واجبات?|واجب|مصاريف|ثمن|تمن)\s*(ال)?(تسجيل|ملف|تكوين|تدريب|فحص|تأشيرة|فيزا|نقل|عقد|طلب)/i,
      /(خلّص|خلص|ادفع|دفع|أدِّ|أد)[^.\n]{0,30}(التسجيل|الملف|التكوين|الفحص|الفيزا|التأشيرة|الضمانة)/i,
      /ضمانة مالية|كوسيون|\bcaution\b|frais (d.inscription|de dossier|de formation|de visa|médicaux|de traitement)/i,
      /(registration|processing|training|application|visa) fee|refundable deposit/i
    ],
    categoryIds: ["RISK-002", "RISK-007"],
    requiresContext: jobOfferContextPattern,
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-025",
      severity: 4,
      confidence: "MEDIUM",
      source: "RULE",
      explanation: "No recruiter can guarantee a visa or a job abroad; such promises are used to collect fees and documents."
    },
    evidence: "The content promises a guaranteed visa, work permit, or job contract abroad.",
    patterns: [
      /(فيزا|تأشيرة|الفيزا|التأشيرة)\s*(مضمونة|مضمون|100)/i,
      /عقد (عمل|شغل|خدمة) (في|ف|بـ?|فـ)\s*(كندا|أوروبا|اوروبا|إسبانيا|اسبانيا|فرنسا|إيطاليا|ايطاليا|ألمانيا|المانيا|الخليج|السعودية|قطر|الإمارات|الامارات|أمريكا|امريكا)/i,
      /visa garanti|garantie? de visa|contrat de travail (au|en) (canada|espagne|france|italie|allemagne|europe)|guaranteed (visa|work permit|job abroad)/i
    ],
    categoryIds: ["RISK-009", "RISK-002"],
    skipInProtectiveContext: true
  },
  {
    signal: {
      signal_id: "SIG-026",
      severity: 2,
      confidence: "LOW",
      source: "RULE",
      explanation: "A job offer whose only contact is a WhatsApp or phone number, with no verifiable company details, cannot be checked before you share personal documents."
    },
    evidence: "The job offer gives a WhatsApp contact as its main channel.",
    patterns: [/واتساب|واتس اب|الواتس|whatsapp|wa\.me\//i],
    categoryIds: ["RISK-002", "RISK-004"],
    requiresContext: jobOfferContextPattern,
    skipInProtectiveContext: true
  }
];

const categoryMap = new Map(riskCategories.map((category) => [category.risk_id, category]));

export function deriveRiskLevel(score: number): RiskLevel {
  if (score >= 75) {
    return "CRITICAL";
  }

  if (score >= 50) {
    return "HIGH";
  }

  if (score >= 25) {
    return "MODERATE";
  }

  return "LOW";
}

export function validateResultInvariants(result: AnalysisResult): string[] {
  const violations: string[] = [];

  if (result.risk_score !== null && result.signals.length === 0) {
    violations.push("Risk score requires supporting signals.");
  }

  if (result.explanation.trim().length === 0) {
    violations.push("Explanation is required.");
  }

  if (result.risk_score !== null && result.risk_level !== deriveRiskLevel(result.risk_score)) {
    violations.push("Risk level must remain consistent with the score bands.");
  }

  return violations;
}

export function analyzeRequest(request: AnalysisRequest): AnalysisResult {
  const normalizedText = buildNormalizedText(request);
  const protectiveContext = protectiveContextPattern.test(normalizedText);
  const directRequest = directRequestPattern.test(normalizedText);
  const urlSignals = [request.url, ...extractUrlsFromText(request.content)].flatMap((url) => detectUrlSignals(url));
  const contentText = (request.content ?? "").toLowerCase().replace(/https?:\/\/\S+/g, " ");
  const textSignals =
    protectiveContext && !directRequest ? [] : detectTextSignals(normalizedText, contentText, directRequest, protectiveContext);
  const signals = dedupeSignals([...textSignals, ...urlSignals]);
  const riskScore = signals.length > 0 ? computeRiskScore(signals) : null;
  const riskLevel = riskScore === null ? null : deriveRiskLevel(riskScore);
  const riskCategoriesForResult = deriveCategories(signals);
  const limitations = buildLimitations(request, signals, protectiveContext);
  const confidence = deriveConfidence(signals, riskScore, request.input_type);
  const evidence = buildEvidence(signals, request, protectiveContext);
  const recommendedActions = buildRecommendedActions(riskLevel, signals);

  const result: AnalysisResult = {
    analysis_id: globalThis.crypto.randomUUID(),
    input_type: request.input_type,
    risk_score: riskScore,
    risk_level: riskLevel,
    confidence,
    risk_categories: riskCategoriesForResult,
    signals,
    evidence,
    summary: buildSummary(signals, riskLevel, protectiveContext),
    explanation: buildExplanation(signals, riskLevel, limitations, protectiveContext),
    recommended_actions: recommendedActions,
    limitations,
    engine_version: RISK_ENGINE_VERSION,
    timestamp: new Date().toISOString()
  };

  AnalysisResultSchema.parse(result);

  const violations = validateResultInvariants(result);

  if (violations.length > 0) {
    throw new Error(`Risk engine invariant violation: ${violations.join(" ")}`);
  }

  return result;
}

function buildNormalizedText(request: AnalysisRequest): string {
  return [request.content ?? "", request.url ?? ""].join(" ").toLowerCase();
}

function detectTextSignals(
  normalizedText: string,
  contentText: string,
  directRequest: boolean,
  protectiveContext: boolean
): DetectedSignal[] {
  const matches: DetectedSignal[] = [];

  for (const rule of textRules) {
    if (rule.skipInProtectiveContext && protectiveContext) {
      continue;
    }

    if (rule.requiresDirectRequest && !directRequest) {
      continue;
    }

    const target = rule.contentOnly ? contentText : normalizedText;

    if (rule.requiresContext && !rule.requiresContext.test(target)) {
      continue;
    }

    if (!rule.patterns.some((pattern) => pattern.test(target))) {
      continue;
    }

    matches.push({
      ...rule.signal,
      evidence: rule.evidence
    });
  }

  return matches;
}

function extractUrlsFromText(content: string | undefined): string[] {
  if (!content) {
    return [];
  }

  const matches = content.match(/https?:\/\/[^\s<>"'()]+|\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy)\/[^\s<>"'()]+/gi) ?? [];

  return matches.map((match) => {
    const trimmed = match.replace(/[.,!?؛،:]+$/u, "");
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  });
}

function detectUrlSignals(urlValue: string | undefined): DetectedSignal[] {
  if (!urlValue) {
    return [];
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(urlValue);
  } catch {
    return [];
  }

  const hostname = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");

  if (isOfficialHost(hostname)) {
    return [];
  }

  const lookalike = findImpersonatedInstitution(hostname);

  if (lookalike) {
    return [
      {
        signal_id: "SIG-007",
        severity: 5,
        confidence: "HIGH",
        evidence: `The link uses the name of ${lookalike} on a domain that is not its official website.`,
        source: "RULE",
        explanation: "Look-alike domains borrow a trusted name so that a fake page looks official."
      }
    ];
  }
  const shortened = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy)$/.test(hostname);
  const ipAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const suspiciousTerms = /(login|verify|secure|update|account|wallet|bonus|gift|livraison|colis|paiement|payment|confirm)/.test(hostname + parsedUrl.pathname.toLowerCase());
  const suspiciousTld = /\.(top|xyz|click|shop|site|online|info|live|icu|buzz|vip)$/.test(hostname);

  if (!shortened && !ipAddress && !suspiciousTerms && !suspiciousTld) {
    return [];
  }

  return [
    {
      signal_id: shortened || ipAddress ? "SIG-017" : "SIG-007",
      severity: shortened || ipAddress ? 5 : 4,
      confidence: "HIGH",
      evidence: "The supplied URL uses a shortened, opaque, or suspicious destination pattern.",
      source: "RULE",
      explanation: "Suspicious URL structure can hide the final destination and is commonly used in phishing flows."
    }
  ];
}

function isOfficialHost(hostname: string): boolean {
  return officialInstitutions.some((institution) =>
    institution.domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))
  );
}

// A host label that starts with an institution name counts as impersonation only
// when what follows looks like a scam add-on (baridmaroc, amanalivraison,
// attijari24), not an unrelated word that happens to share the start (posterizer).
const IMPERSONATION_SUFFIX =
  /^(\d+|ma|maroc|morocco|bank|banque|online|en-ligne|secure|securite|login|connexion|pay|paiement|payment|service|services|client|clients|support|help|app|web|net|info|colis|livraison|delivery|track|tracking|verify|verification|update|account|compte|bonus|cadeau|gift|promo)+$/;

function findImpersonatedInstitution(hostname: string): string | null {
  const labels = hostname.split(/[.-]/).filter(Boolean);

  for (const institution of officialInstitutions) {
    const matches = institution.hostTokens.some((token) =>
      labels.some((label) => label === token || label === `${token}bank` || (token.length >= 5 && label.startsWith(token) && IMPERSONATION_SUFFIX.test(label.slice(token.length))))
    );

    if (matches) {
      return institution.name;
    }
  }

  return findTyposquattedInstitution(hostname);
}

// Typosquatting: one letter changed, swapped, added or removed
// (attijariwafabnak.com, jurnia-ma.shop, c1hbank.ma). Digits that look like
// letters are read as those letters first. Only names of 5+ letters are
// compared, so short acronyms (CIH, BCP, IAM) never match ordinary words.
const LOOKALIKE_CHARS: Array<[RegExp, string]> = [
  [/0/g, "o"],
  [/1/g, "i"],
  [/3/g, "e"],
  [/4/g, "a"],
  [/5/g, "s"],
  [/7/g, "t"],
  [/rn/g, "m"],
  [/vv/g, "w"]
];

export function normalizeLookalike(label: string): string {
  return LOOKALIKE_CHARS.reduce((value, [pattern, letter]) => value.replace(pattern, letter), label.toLowerCase());
}

/** Optimal string alignment distance (Levenshtein plus adjacent swaps). */
export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

function findTyposquattedInstitution(hostname: string): string | null {
  const parts = hostname.split(".").filter(Boolean);
  // Each dot label, its hyphen pieces, and the label with hyphens removed.
  const candidates = new Set<string>();
  for (const part of parts) {
    candidates.add(normalizeLookalike(part.replace(/-/g, "")));
    for (const piece of part.split("-")) if (piece) candidates.add(normalizeLookalike(piece));
  }

  for (const institution of officialInstitutions) {
    const names = new Set<string>([
      ...institution.hostTokens,
      ...institution.domains.map((domain) => domain.split(".")[0]!)
    ]);
    for (const name of names) {
      if (name.length < 5) continue;
      for (const candidate of candidates) {
        if (candidate === name || candidate.startsWith(name)) return institution.name;
        if (candidate.length >= 4 && editDistance(candidate, name) <= 1) return institution.name;
      }
    }
  }
  return null;
}

function dedupeSignals(signals: DetectedSignal[]): DetectedSignal[] {
  const signalMap = new Map<string, DetectedSignal>();

  for (const signal of signals) {
    const current = signalMap.get(signal.signal_id);

    if (!current || current.severity < signal.severity) {
      signalMap.set(signal.signal_id, signal);
    }
  }

  return [...signalMap.values()];
}

function computeRiskScore(signals: DetectedSignal[]): number {
  let score = signals.reduce((total, signal) => total + signal.severity * 9, 0);
  const signalIds = new Set(signals.map((signal) => signal.signal_id));

  if (signalIds.has("SIG-001") && signalIds.has("SIG-014")) {
    score += 15;
  }

  if (signalIds.has("SIG-006") && (signalIds.has("SIG-013") || signalIds.has("SIG-014"))) {
    score += 15;
  }

  if ((signalIds.has("SIG-007") || signalIds.has("SIG-017")) && (signalIds.has("SIG-013") || signalIds.has("SIG-014"))) {
    score += 10;
  }

  if (signalIds.has("SIG-004") && signalIds.has("SIG-001")) {
    score += 10;
  }

  if (signalIds.has("SIG-005") && signalIds.has("SIG-003")) {
    score += 15;
  }

  if (signalIds.has("SIG-005") && (signalIds.has("SIG-007") || signalIds.has("SIG-017"))) {
    score += 8;
  }

  if (signalIds.has("SIG-024") && (signalIds.has("SIG-025") || signalIds.has("SIG-026"))) {
    score += 12;
  }

  return Math.min(score, 100);
}

function deriveCategories(signals: DetectedSignal[]) {
  const categoryIds = new Set<RiskCategoryId>();

  for (const signal of signals) {
    for (const rule of textRules) {
      if (rule.signal.signal_id === signal.signal_id) {
        for (const categoryId of rule.categoryIds) {
          categoryIds.add(categoryId);
        }
      }
    }

    if (signal.signal_id === "SIG-007" || signal.signal_id === "SIG-017") {
      categoryIds.add("RISK-008");
      categoryIds.add("RISK-001");
    }
  }

  return [...categoryIds]
    .map((categoryId) => categoryMap.get(categoryId))
    .filter((category): category is (typeof riskCategories)[number] => Boolean(category));
}

function buildLimitations(
  request: AnalysisRequest,
  signals: DetectedSignal[],
  protectiveContext: boolean
): string[] {
  const limitations = [
    "No external sender identity verification was performed.",
    "No external reputation or threat-intelligence lookup was performed."
  ];

  if (request.input_type !== "INPUT-URL") {
    limitations.push("The analysis is based on message and URL patterns only; surrounding conversation context may be incomplete.");
  }

  if (signals.length === 0 && protectiveContext) {
    limitations.push("Protective or educational wording reduced rule-based risk detection in this result.");
  }

  return limitations;
}

function deriveConfidence(
  signals: DetectedSignal[],
  riskScore: number | null,
  inputType: AnalysisRequest["input_type"]
): Confidence {
  if (signals.length === 0) {
    return inputType === "INPUT-MIXED" ? "MEDIUM" : "LOW";
  }

  if ((riskScore ?? 0) >= 75 || signals.length >= 3) {
    return "HIGH";
  }

  if ((riskScore ?? 0) >= 40 || signals.length >= 2) {
    return "MEDIUM";
  }

  return "LOW";
}

function buildEvidence(
  signals: DetectedSignal[],
  request: AnalysisRequest,
  protectiveContext: boolean
): string[] {
  if (signals.length === 0) {
    return protectiveContext
      ? ["The content appears to use warning or awareness language rather than a direct risky request."]
      : ["No strong rule-based risk signals were detected in the provided input."];
  }

  const evidence = signals.map((signal) => signal.evidence);

  if (request.url) {
    evidence.push("A URL was included and evaluated with deterministic URL-pattern checks.");
  }

  return evidence;
}

function buildSummary(
  signals: DetectedSignal[],
  riskLevel: RiskLevel | null,
  protectiveContext: boolean
): string {
  if (signals.length === 0) {
    return protectiveContext
      ? "The content looks more like awareness or protective guidance than an active risk attempt."
      : "No strong digital-risk pattern was detected from the current rule set.";
  }

  return `The content shows a ${riskLevel?.toLowerCase() ?? "moderate"} digital-risk pattern based on detected rule signals.`;
}

function buildExplanation(
  signals: DetectedSignal[],
  riskLevel: RiskLevel | null,
  limitations: string[],
  protectiveContext: boolean
): string {
  if (signals.length === 0) {
    return protectiveContext
      ? `What we noticed: the text uses warning-oriented language. Why it matters: educational context can mention risky terms without making a risky request. What we cannot verify: ${limitations.join(" ")} What you can do: continue to verify any real sender through official channels if this message is tied to a live interaction.`
      : `What we noticed: no strong rule-based signals were detected. Why it matters: the current deterministic checks did not find a clear phishing, scam, or impersonation pattern. What we cannot verify: ${limitations.join(" ")} What you can do: stay cautious and verify unexpected claims through official channels.`;
  }

  const signalSummary = signals
    .map((signal) => signal.explanation)
    .join(" ");

  return `What we noticed: ${signals.length} risk signal(s) were detected. Why it matters: ${signalSummary} The combined pattern maps to a ${riskLevel?.toLowerCase() ?? "moderate"} risk assessment. What we cannot verify: ${limitations.join(" ")} What you can do: use the recommended actions below before responding or sharing sensitive information.`;
}

function buildRecommendedActions(
  riskLevel: RiskLevel | null,
  signals: DetectedSignal[]
): RecommendedAction[] {
  if (signals.length === 0) {
    return [
      {
        level: "INFO",
        title: "Keep normal verification habits",
        description: "If the request becomes active or asks for sensitive action later, verify it through a trusted official channel."
      }
    ];
  }

  const actions: RecommendedAction[] = [
    {
      level: riskLevel === "CRITICAL" || riskLevel === "HIGH" ? "AVOID" : "CAUTION",
      title: "Do not act on the request immediately",
      description: "Pause before clicking links, sharing codes, or sending money until the request is independently verified."
    },
    {
      level: "VERIFY",
      title: "Verify through an official channel",
      description: "Contact the claimed institution through a trusted phone number, website, or app rather than using details from the message."
    }
  ];

  if (signals.some((signal) => signal.signal_id === "SIG-013" || signal.signal_id === "SIG-014")) {
    actions.unshift({
      level: "AVOID",
      title: "Do not share credentials or verification codes",
      description: "Legitimate institutions should not ask you to send passwords or one-time login codes in a message."
    });
  }

  if (riskLevel === "CRITICAL") {
    actions.push({
      level: "ESCALATE",
      title: "Escalate to a trusted security or support contact",
      description: "If the message targets work, banking, or an important account, notify the relevant trusted team before taking action."
    });
  }

  return actions;
}

