// MIRROR-Shield, phase 1 (issue #16): defensive checks that run on the device.
// Nothing here visits a website, sends data or needs a key. The link check
// reads the structure of the address only; the phone and account checks are
// guided self-checks. Each finding carries its own explanation and fix, so
// no level is shown without the reasons behind it.
import { analyzeRequest } from "@mirrorai/risk-engine";
import type { Lang } from "./i18n";

type Text = Record<Lang, string>;

export type Severity = "high" | "medium" | "low" | "good";

export type LinkFinding = { id: string; severity: Severity; title: Text; why: Text };

export type LinkCheck =
  | { ok: false; reason: "empty" | "invalid" }
  | { ok: true; host: string; level: "high" | "medium" | "low" | "none"; findings: LinkFinding[] };

const SHORTENERS = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|ow\.ly|shorturl\.at|t\.ly)$/;

const F: Record<string, Omit<LinkFinding, "id">> = {
  http: {
    severity: "high",
    title: { ar: "الرابط غير مشفّر (http)", fr: "Lien non chiffré (http)" },
    why: {
      ar: "ما تكتبه في هذه الصفحة يمرّ دون تشفير. لا تُدخل فيها كلمة سر ولا رقم بطاقة.",
      fr: "Ce que vous tapez sur cette page circule sans chiffrement. N’y saisissez ni mot de passe ni numéro de carte."
    }
  },
  noScheme: {
    severity: "low",
    title: { ar: "لم يظهر هل الرابط مشفّر", fr: "Impossible de savoir si le lien est chiffré" },
    why: {
      ar: "الرابط لا يبدأ بـ https://. حين تفتحه، تأكّد من وجود القفل 🔒 بجانب العنوان.",
      fr: "Le lien ne commence pas par https://. En l’ouvrant, vérifiez le cadenas 🔒 près de l’adresse."
    }
  },
  ip: {
    severity: "high",
    title: { ar: "عنوان رقمي بدل اسم موقع", fr: "Adresse numérique au lieu d’un nom" },
    why: {
      ar: "المواقع الرسمية تستعمل اسماً واضحاً. العنوان الرقمي يُستعمل غالباً لإخفاء صاحب الصفحة.",
      fr: "Les sites officiels utilisent un nom clair. Une adresse IP sert souvent à cacher le propriétaire de la page."
    }
  },
  userinfo: {
    severity: "high",
    title: { ar: "الرابط يخفي وجهته الحقيقية (@)", fr: "Le lien cache sa vraie destination (@)" },
    why: {
      ar: "كل ما يأتي قبل الرمز @ يُتجاهَل. الوجهة الحقيقية هي ما بعده، وهي حيلة معروفة للتمويه.",
      fr: "Tout ce qui précède le @ est ignoré : la vraie destination est après. C’est une ruse connue."
    }
  },
  punycode: {
    severity: "high",
    title: { ar: "حروف مموّهة في اسم الموقع", fr: "Caractères trompeurs dans le nom du site" },
    why: {
      ar: "اسم الموقع يحتوي حروفاً من لغات أخرى تشبه الحروف اللاتينية، لتقليد اسم موقع معروف.",
      fr: "Le nom contient des lettres d’autres alphabets qui imitent l’alphabet latin, pour copier un site connu."
    }
  },
  lookalike: {
    severity: "high",
    title: { ar: "اسم جهة معروفة على موقع غير رسمي", fr: "Nom d’un organisme connu sur un site non officiel" },
    why: {
      ar: "الرابط يستعمل اسم بنك أو مؤسسة أو شركة معروفة، أو يقلّده بتغيير حرف أو رقم (مثل jurnia بدل jumia)، لكنه ليس موقعها الرسمي. اكتب عنوان الموقع الرسمي بنفسك.",
      fr: "Le lien reprend le nom d’une banque ou d’un organisme connu, ou l’imite en changeant une lettre ou un chiffre (jurnia au lieu de jumia), sans être son site officiel. Tapez vous-même l’adresse officielle."
    }
  },
  pattern: {
    severity: "medium",
    title: { ar: "بنية رابط تُستعمل في التصيّد", fr: "Structure de lien utilisée pour l’hameçonnage" },
    why: {
      ar: "الرابط فيه كلمات مثل «تسجيل الدخول» أو «تأكيد» أو «هدية»، أو امتداد رخيص كثير الاستعمال في الاحتيال.",
      fr: "Le lien contient des mots comme « connexion », « confirmer » ou « cadeau », ou une extension souvent utilisée pour les arnaques."
    }
  },
  shortener: {
    severity: "medium",
    title: { ar: "رابط مختصر يخفي الوجهة", fr: "Lien raccourci qui cache la destination" },
    why: {
      ar: "لا يمكن معرفة الصفحة التي سيفتحها. اطلب من المرسل الرابط الكامل.",
      fr: "Impossible de savoir quelle page il ouvrira. Demandez le lien complet à l’expéditeur."
    }
  },
  deep: {
    severity: "low",
    title: { ar: "اسم موقع طويل أو متشعّب", fr: "Nom de site long ou très découpé" },
    why: {
      ar: "الأسماء الطويلة كثيرة النقاط تُستعمل لوضع اسم معروف في البداية وإخفاء الموقع الحقيقي في النهاية. اقرأ آخر جزء قبل .com أو .ma.",
      fr: "Les noms longs et découpés placent un nom connu au début et cachent le vrai site à la fin. Lisez la partie juste avant .com ou .ma."
    }
  },
  port: {
    severity: "low",
    title: { ar: "منفذ غير معتاد في الرابط", fr: "Port inhabituel dans le lien" },
    why: {
      ar: "المواقع العادية لا تضيف رقماً بعد اسمها (مثل :8080). قد يكون خادماً مؤقتاً.",
      fr: "Les sites ordinaires n’ajoutent pas de numéro après leur nom (comme :8080). Il peut s’agir d’un serveur temporaire."
    }
  },
  official: {
    severity: "good",
    title: { ar: "عنوان رسمي معروف", fr: "Adresse officielle connue" },
    why: {
      ar: "هذا العنوان من قائمة المواقع الرسمية المعروفة لدى درع القرار. ومع ذلك، تأكّد أنك وصلت إليه بنفسك لا عبر رسالة.",
      fr: "Cette adresse figure dans la liste des sites officiels connus de Bouclier Décision. Vérifiez quand même que vous y êtes allé vous-même."
    }
  }
};

function finding(id: keyof typeof F): LinkFinding {
  return { id, ...F[id]! };
}

/** Reads the address only: the site is never opened or contacted. */
export function checkLink(raw: string): LinkCheck {
  const input = raw.trim();
  if (!input) return { ok: false, reason: "empty" };

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input);
  let url: URL;
  try {
    url = new URL(hasScheme ? input : `https://${input}`);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) return { ok: false, reason: "invalid" };

  const host = url.hostname.toLowerCase();
  const bare = host.replace(/^www\./, "");
  const findings: LinkFinding[] = [];

  if (!hasScheme) findings.push(finding("noScheme"));
  else if (url.protocol === "http:") findings.push(finding("http"));
  if (url.username || /^[^/]*@/.test(input.replace(/^[a-z]+:\/\//i, ""))) findings.push(finding("userinfo"));
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[")) findings.push(finding("ip"));
  if (host.split(".").some((label) => label.startsWith("xn--"))) findings.push(finding("punycode"));
  if (SHORTENERS.test(bare)) findings.push(finding("shortener"));
  if (url.port && url.port !== "80" && url.port !== "443") findings.push(finding("port"));
  if (bare.split(".").length >= 5 || bare.length > 45) findings.push(finding("deep"));

  // The risk engine owns the look-alike and suspicious-pattern rules; reuse it
  // so the methodology stays in one versioned place.
  const engine = analyzeRequest({ input_type: "INPUT-URL", url: url.href });
  const ids = new Set(engine.signals.map((s) => s.signal_id));
  const known = new Set(findings.map((f) => f.id));
  if (ids.has("SIG-007")) {
    const lookalike = engine.signals.some((s) => s.signal_id === "SIG-007" && s.severity >= 5);
    findings.push(finding(lookalike ? "lookalike" : "pattern"));
  }
  if (ids.has("SIG-017") && !known.has("ip") && !known.has("shortener")) findings.push(finding("shortener"));

  const risky = findings.filter((f) => f.severity !== "good");
  const level = risky.some((f) => f.severity === "high")
    ? "high"
    : risky.some((f) => f.severity === "medium")
      ? "medium"
      : risky.length
        ? "low"
        : "none";

  if (level === "none" && engine.signals.length === 0 && isListedOfficial(bare)) findings.push(finding("official"));

  return { ok: true, host, level, findings };
}

const OFFICIAL_HINTS = /(^|\.)(gov\.ma|barid\.ma|cnss\.ma|tax\.gov\.ma|attijariwafabank\.com|cihbank\.ma|groupebcp\.com|bankofafrica\.ma|iam\.ma|inwi\.ma|orange\.ma|jumia\.ma|nesthive\.ma)$/;

function isListedOfficial(host: string): boolean {
  return OFFICIAL_HINTS.test(host);
}

// ---------------------------------------------------------------- self-checks

export type Answer = "yes" | "no" | "unsure";

export type CheckItem = { id: string; weight: 1 | 2 | 3; q: Text; fix: Text };

export type Checklist = { id: "phone" | "accounts"; icon: string; tone: string; title: Text; text: Text; items: CheckItem[] };

export const checklists: Checklist[] = [
  {
    id: "phone",
    icon: "📱",
    tone: "tone-teal",
    title: { ar: "فحص الهاتف", fr: "Vérifier le téléphone" },
    text: { ar: "8 أسئلة عن إعدادات هاتفك وتطبيقاته", fr: "8 questions sur les réglages et les applis" },
    items: [
      {
        id: "lock",
        weight: 3,
        q: { ar: "هل لهاتفك قفل شاشة (رمز أو بصمة أو نمط)؟", fr: "Votre téléphone a-t-il un verrouillage (code, empreinte ou schéma) ?" },
        fix: {
          ar: "الإعدادات ← الأمان ← قفل الشاشة. اختر رمزاً من 6 أرقام على الأقل، لا تاريخ ميلادك.",
          fr: "Paramètres → Sécurité → Verrouillage de l’écran. Choisissez un code d’au moins 6 chiffres, pas votre date de naissance."
        }
      },
      {
        id: "update",
        weight: 3,
        q: { ar: "هل نظام هاتفك محدَّث (آخر تحديث متاح)؟", fr: "Le système de votre téléphone est-il à jour ?" },
        fix: {
          ar: "الإعدادات ← النظام ← تحديث البرنامج. التحديثات تسدّ ثغرات يستغلّها المحتالون.",
          fr: "Paramètres → Système → Mise à jour. Les mises à jour ferment des failles exploitées par les fraudeurs."
        }
      },
      {
        id: "store",
        weight: 3,
        q: { ar: "هل كل تطبيقاتك من Google Play أو متجر هاتفك الرسمي فقط؟", fr: "Toutes vos applis viennent-elles uniquement de Google Play ou du store officiel ?" },
        fix: {
          ar: "احذف كل تطبيق نزّلته كملف APK من واتساب أو موقع ما. هذه أكثر طريقة لسرقة الحسابات البنكية.",
          fr: "Supprimez toute appli installée depuis un fichier APK reçu sur WhatsApp ou un site. C’est la première voie de vol de comptes bancaires."
        }
      },
      {
        id: "unknown",
        weight: 2,
        q: { ar: "هل خيار «تثبيت التطبيقات من مصادر غير معروفة» مُطفأ؟", fr: "L’option « Installer des applis de sources inconnues » est-elle désactivée ?" },
        fix: {
          ar: "الإعدادات ← التطبيقات ← وصول خاص ← تثبيت التطبيقات غير المعروفة. أطفئه لكل تطبيق.",
          fr: "Paramètres → Applis → Accès spécial → Installer des applis inconnues. Désactivez-le pour chaque appli."
        }
      },
      {
        id: "accessibility",
        weight: 3,
        q: {
          ar: "هل تعرف كل تطبيق له صلاحية «تسهيل الاستخدام» (Accessibility)؟",
          fr: "Connaissez-vous chaque appli qui a l’autorisation « Accessibilité » ?"
        },
        fix: {
          ar: "الإعدادات ← تسهيل الاستخدام ← التطبيقات المثبتة. هذه الصلاحية تسمح بقراءة الشاشة وكتابة الرموز. أطفئها لكل تطبيق لا تعرفه.",
          fr: "Paramètres → Accessibilité → Applis installées. Cette autorisation permet de lire l’écran et de taper à votre place. Coupez-la pour toute appli inconnue."
        }
      },
      {
        id: "playprotect",
        weight: 2,
        q: { ar: "هل Play Protect مفعّل؟", fr: "Play Protect est-il activé ?" },
        fix: {
          ar: "افتح Google Play ← صورة حسابك ← Play Protect ← شغّل «فحص التطبيقات».",
          fr: "Ouvrez Google Play → votre photo → Play Protect → activez « Analyser les applis »."
        }
      },
      {
        id: "permissions",
        weight: 1,
        q: { ar: "هل راجعت صلاحيات الرسائل والميكروفون والموقع خلال آخر 3 أشهر؟", fr: "Avez-vous revu les accès SMS, micro et position ces 3 derniers mois ?" },
        fix: {
          ar: "الإعدادات ← الخصوصية ← مدير الأذونات. اسحب صلاحية الرسائل القصيرة من كل تطبيق لا يحتاجها.",
          fr: "Paramètres → Confidentialité → Gestionnaire d’autorisations. Retirez l’accès aux SMS aux applis qui n’en ont pas besoin."
        }
      },
      {
        id: "backup",
        weight: 1,
        q: { ar: "هل لديك نسخة احتياطية من صورك وجهات اتصالك؟", fr: "Avez-vous une sauvegarde de vos photos et contacts ?" },
        fix: {
          ar: "فعّل النسخ الاحتياطي في الإعدادات ← Google ← النسخ الاحتياطي. إن ضاع الهاتف أو سُرق، لا تضيع ذكرياتك.",
          fr: "Activez Paramètres → Google → Sauvegarde. Si le téléphone est perdu ou volé, vos souvenirs restent."
        }
      }
    ]
  },
  {
    id: "accounts",
    icon: "🔐",
    tone: "tone-violet",
    title: { ar: "فحص الحسابات", fr: "Vérifier les comptes" },
    text: { ar: "7 أسئلة عن بريدك وواتساب وحساباتك", fr: "7 questions sur e-mail, WhatsApp et comptes" },
    items: [
      {
        id: "2fa-mail",
        weight: 3,
        q: { ar: "هل فعّلت التحقق بخطوتين في بريدك (Gmail مثلاً)؟", fr: "La validation en deux étapes est-elle activée sur votre e-mail ?" },
        fix: {
          ar: "myaccount.google.com ← الأمان ← التحقق بخطوتين. البريد هو مفتاح كل حساباتك الأخرى.",
          fr: "myaccount.google.com → Sécurité → Validation en deux étapes. L’e-mail est la clé de tous vos autres comptes."
        }
      },
      {
        id: "2fa-wa",
        weight: 3,
        q: { ar: "هل فعّلت «التحقق بخطوتين» في واتساب (رمز PIN)؟", fr: "La « vérification en deux étapes » (code PIN) est-elle activée sur WhatsApp ?" },
        fix: {
          ar: "واتساب ← الإعدادات ← الحساب ← التحقق بخطوتين. هكذا لا يُسرق حسابك حتى لو حصل أحد على رمز SMS.",
          fr: "WhatsApp → Paramètres → Compte → Vérification en deux étapes. Votre compte reste protégé même si quelqu’un obtient le code SMS."
        }
      },
      {
        id: "reuse",
        weight: 3,
        q: { ar: "هل لكل حساب مهم كلمة سر مختلفة؟", fr: "Chaque compte important a-t-il un mot de passe différent ?" },
        fix: {
          ar: "ابدأ بالبريد والبنك وفيسبوك: كلمة سر طويلة مختلفة لكل منها. مدير كلمات السر في هاتفك يحفظها عنك.",
          fr: "Commencez par l’e-mail, la banque et Facebook : un mot de passe long et différent pour chacun. Le gestionnaire de votre téléphone les retient."
        }
      },
      {
        id: "recovery",
        weight: 2,
        q: { ar: "هل رقم هاتفك وبريد الاسترجاع في حساباتك صحيحان وما زلت تملكهما؟", fr: "Le numéro et l’e-mail de récupération de vos comptes sont-ils à jour et à vous ?" },
        fix: {
          ar: "راجعهما في إعدادات الأمان لكل حساب. بدونهما لن تسترجع حسابك إن سُرق.",
          fr: "Vérifiez-les dans les réglages de sécurité de chaque compte. Sans eux, impossible de récupérer un compte volé."
        }
      },
      {
        id: "sessions",
        weight: 2,
        q: { ar: "هل راجعت الأجهزة المتصلة بحساباتك (واتساب ويب، فيسبوك، Gmail)؟", fr: "Avez-vous vérifié les appareils connectés (WhatsApp Web, Facebook, Gmail) ?" },
        fix: {
          ar: "واتساب ← الأجهزة المرتبطة. وفي فيسبوك وGmail: «أين سجّلت الدخول». أخرِج كل جهاز لا تعرفه.",
          fr: "WhatsApp → Appareils connectés ; Facebook et Gmail : « Où vous êtes connecté ». Déconnectez tout appareil inconnu."
        }
      },
      {
        id: "codes",
        weight: 3,
        q: { ar: "هل تعرف أنه لا يجوز أبداً إعطاء رمز SMS لأحد، حتى لو قال إنه من البنك؟", fr: "Savez-vous qu’il ne faut jamais donner un code SMS, même à quelqu’un qui dit être la banque ?" },
        fix: {
          ar: "البنك وواتساب وأي شركة حقيقية لن تطلب منك الرمز أبداً. من يطلبه محتال، أغلق المكالمة.",
          fr: "Ni la banque, ni WhatsApp, ni aucune vraie entreprise ne vous demandera ce code. Celui qui le demande est un fraudeur : raccrochez."
        }
      },
      {
        id: "public",
        weight: 1,
        q: { ar: "هل صورة البطاقة الوطنية ورقم هاتفك غير منشورين علناً؟", fr: "Votre CIN et votre numéro sont-ils absents des publications publiques ?" },
        fix: {
          ar: "احذف المنشورات التي تظهر فيها البطاقة الوطنية أو جواز السفر، واجعل رقمك مرئياً لجهات اتصالك فقط.",
          fr: "Supprimez les publications montrant CIN ou passeport, et limitez votre numéro à vos contacts."
        }
      }
    ]
  }
];

export type ChecklistScore = {
  percent: number;
  level: "strong" | "fair" | "weak";
  toFix: CheckItem[];
  unsure: number;
};

/** "unsure" counts as not yet protected: it is shown as a fix, never as safe. */
export function scoreChecklist(list: Checklist, answers: Record<string, Answer | undefined>): ChecklistScore {
  const total = list.items.reduce((sum, item) => sum + item.weight, 0);
  const got = list.items.reduce((sum, item) => sum + (answers[item.id] === "yes" ? item.weight : 0), 0);
  const percent = Math.round((got / total) * 100);
  const toFix = list.items
    .filter((item) => answers[item.id] !== "yes")
    .sort((a, b) => b.weight - a.weight);
  const unsure = list.items.filter((item) => answers[item.id] === "unsure").length;
  const level = percent >= 80 ? "strong" : percent >= 50 ? "fair" : "weak";
  return { percent, level, toFix, unsure };
}
