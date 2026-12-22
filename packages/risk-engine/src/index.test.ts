import { describe, expect, it } from "vitest";
import { AnalysisResultSchema } from "@mirrorai/shared";
import {
  analyzeRequest,
  deriveRiskLevel,
  editDistance,
  normalizeLookalike,
  validateResultInvariants
} from "./index.js";

describe("analyzeRequest", () => {
  it("returns a critical result for a compound phishing-style message", () => {
    const result = analyzeRequest({
      input_type: "INPUT-TEXT",
      content: "عاجل: نحن من البنك. أرسل رمز التحقق الآن وإلا سيتم إيقاف الحساب فورًا"
    });

    expect(() => AnalysisResultSchema.parse(result)).not.toThrow();
    expect(result.risk_score).not.toBeNull();
    expect(result.risk_level).toBe("CRITICAL");
    expect(result.risk_score).toBeGreaterThanOrEqual(75);
    expect(result.signals.map((signal) => signal.signal_id)).toEqual(
      expect.arrayContaining(["SIG-001", "SIG-006", "SIG-014"])
    );
    expect(validateResultInvariants(result)).toEqual([]);
  });

  it("suppresses warnings that look educational rather than malicious", () => {
    const result = analyzeRequest({
      input_type: "INPUT-TEXT",
      content: "تحذير أمني: لا تشارك رمز التحقق مع أي شخص ولا تضغط على الروابط المجهولة"
    });

    expect(result.risk_score).toBeNull();
    expect(result.risk_level).toBeNull();
    expect(result.signals).toEqual([]);
    expect(result.evidence[0]).toContain("warning or awareness language");
    expect(validateResultInvariants(result)).toEqual([]);
  });

  it("derives categories and level for suspicious URLs", () => {
    const result = analyzeRequest({
      input_type: "INPUT-URL",
      url: "https://bit.ly/secure-login-update"
    });

    expect(result.risk_score).not.toBeNull();
    expect(deriveRiskLevel(result.risk_score ?? 0)).toBe(result.risk_level);
    expect(result.risk_categories.map((category) => category.risk_id)).toEqual(
      expect.arrayContaining(["RISK-008", "RISK-001"])
    );
    expect(result.signals.map((signal) => signal.signal_id)).toContain("SIG-017");
  });
});
describe("Moroccan Darija and French coverage", () => {
  const riskyCases: Array<[string, string, string[]]> = [
    ["Darija prize and code request", "سلام خويا، ربحتي كادو من اتصالات المغرب، صيفط ليا الكود اللي جاك فالميساج", ["SIG-005", "SIG-006", "SIG-014"]],
    ["Latin-script Darija code request", "sift lia l code li jak daba daba", ["SIG-001", "SIG-014"]],
    ["French prize and verification code", "Félicitations, vous avez gagné un iPhone. Envoyez votre code de vérification maintenant", ["SIG-001", "SIG-005", "SIG-014"]],
    ["Moroccan bank look-alike link in text", "عزيزي العميل، حسابك في CIH Bank سيتم توقيفه، ادخل هنا لتأكيد معلوماتك: http://cih-secure-ma.xyz", ["SIG-006", "SIG-007"]],
    ["French parcel fee scam", "Votre colis Amana est bloqué, payez 12 DH de frais: http://amana-livraison.top", ["SIG-004", "SIG-006", "SIG-007"]]
  ];

  it.each(riskyCases)("flags %s", (_label, content, expectedSignals) => {
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content });

    expect(result.risk_level === "HIGH" || result.risk_level === "CRITICAL").toBe(true);
    expect(result.signals.map((signal) => signal.signal_id)).toEqual(expect.arrayContaining(expectedSignals));
    expect(validateResultInvariants(result)).toEqual([]);
  });

  const benignCases: Array<[string, string]> = [
    ["everyday Darija", "فين نتا دابا؟ نتلاقاو فالقهوة مع الخمسة"],
    ["everyday French", "Bonjour, la réunion est demain à 10h au bureau"],
    ["Darija request without risk", "عافاك صيفط ليا الصورة ديال الدار"],
    ["Darija security advice", "رد البال: البانكة ما كتطلبش منك الكود، ما تصيفطش الكود لحتى واحد"],
    ["French security advice", "Ne partagez jamais votre code de vérification"]
  ];

  it.each(benignCases)("does not score %s", (_label, content) => {
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content });

    expect(result.risk_score).toBeNull();
    expect(result.signals).toEqual([]);
  });
});

describe("misleading content signals", () => {
  it("flags unsourced viral claims without calling them false", () => {
    const result = analyzeRequest({
      input_type: "INPUT-TEXT",
      content: "حسب مصادر مطلعة، الخبر مؤكد 100%، انشر قبل الحذف"
    });

    expect(result.signals.map((signal) => signal.signal_id)).toEqual(
      expect.arrayContaining(["SIG-020", "SIG-021", "SIG-023"])
    );
    expect(result.risk_categories.map((category) => category.risk_id)).toContain("RISK-011");
    expect(validateResultInvariants(result)).toEqual([]);
  });

  it("flags French and Darija viral sharing pressure", () => {
    for (const content of ["Selon nos sources, c'est un scandale, partagez avant qu'il soit supprimé", "سمعت بلي كاين فضيحة، بارطاجي قبل ما يتمسح"]) {
      const result = analyzeRequest({ input_type: "INPUT-TEXT", content });
      expect(result.signals.map((signal) => signal.signal_id)).toEqual(expect.arrayContaining(["SIG-020", "SIG-021", "SIG-022"]));
    }
  });

  it("keeps a single weak misinformation cue at a low level", () => {
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content: "مفاجأة كبرى في مباراة الأمس" });

    expect(result.risk_level).toBe("LOW");
  });
});

describe("coverage gaps found in live testing (risk-v0.2)", () => {
  it("flags an Arabic account-suspension message with a look-alike bank link", () => {
    const result = analyzeRequest({
      input_type: "INPUT-MIXED",
      content: "عزيزي الزبون، تم تعليق حسابك البنكي. المرجو تأكيد معلوماتك عبر الرابط خلال 24 ساعة",
      url: "https://attijari-secure.com/login"
    });

    expect(result.risk_level).toBe("CRITICAL");
    expect(result.signals.map((signal) => signal.signal_id)).toEqual(
      expect.arrayContaining(["SIG-001", "SIG-003", "SIG-007", "SIG-010"])
    );
    expect(validateResultInvariants(result)).toEqual([]);
  });

  it("treats a prize plus a card-number request as high risk", () => {
    const result = analyzeRequest({
      input_type: "INPUT-TEXT",
      content: "مبروك ربحت آيفون، أرسل رقم بطاقتك لاستلام الجائزة"
    });

    expect(result.risk_level === "HIGH" || result.risk_level === "CRITICAL").toBe(true);
    expect(result.signals.map((signal) => signal.signal_id)).toEqual(expect.arrayContaining(["SIG-003", "SIG-005"]));
  });

  it("flags a look-alike institution domain submitted on its own", () => {
    const result = analyzeRequest({ input_type: "INPUT-URL", url: "https://cihbank-ma.com" });

    expect(result.signals.map((signal) => signal.signal_id)).toContain("SIG-007");
    expect(result.risk_categories.map((category) => category.risk_id)).toContain("RISK-008");
  });

  it("does not report impersonation for an official domain or its subdomain", () => {
    for (const url of ["https://www.attijariwafabank.com", "https://online.attijariwafabank.com", "https://www.cnss.ma"]) {
      const result = analyzeRequest({ input_type: "INPUT-MIXED", content: "تفقد رصيدك", url });
      expect(result.signals).toEqual([]);
      expect(result.risk_score).toBeNull();
    }
  });

  it("does not treat an unrelated word that starts with an institution name as a look-alike", () => {
    for (const url of ["https://posterizer.app", "https://www.posters-shop.com"]) {
      const result = analyzeRequest({ input_type: "INPUT-URL", url });
      expect(result.signals.map((signal) => signal.signal_id)).not.toContain("SIG-007");
    }
  });

  it("still flags an institution name with a scam add-on glued to it", () => {
    for (const url of ["https://baridmaroc.top", "https://amanalivraison.xyz", "https://attijari24.com"]) {
      const result = analyzeRequest({ input_type: "INPUT-URL", url });
      expect(result.signals.map((signal) => signal.signal_id)).toContain("SIG-007");
    }
  });

  it("does not match short institution names inside unrelated domains", () => {
    const result = analyzeRequest({ input_type: "INPUT-URL", url: "https://www.william-shop.com" });

    expect(result.signals).toEqual([]);
  });

  it("does not score an ordinary appointment confirmation", () => {
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content: "المرجو تأكيد موعدك مع الطبيب غداً" });

    expect(result.risk_score).toBeNull();
  });
});

describe("recruitment scam signals", () => {
  const scamCases: Array<[string, string, string[]]> = [
    ["Darija job ad asking for a registration fee", "إعلان عن توظيف عمال فالمنجم، خلص 300 درهم ديال التسجيل وصيفط البطاقة الوطنية على الواتساب", ["SIG-024", "SIG-026"]],
    ["job abroad with a guaranteed visa and a file fee", "فرصة عمل فكندا: عقد عمل في كندا مع فيزا مضمونة، رسوم الملف 2000 درهم، تواصل واتساب", ["SIG-024", "SIG-025"]],
    ["French job ad with a file fee", "Offre d'emploi agent de sécurité, frais de dossier 500 DH, contact WhatsApp", ["SIG-024", "SIG-026"]]
  ];

  it.each(scamCases)("flags %s", (_label, content, expectedSignals) => {
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content });

    expect(result.risk_level === "HIGH" || result.risk_level === "CRITICAL").toBe(true);
    expect(result.signals.map((signal) => signal.signal_id)).toEqual(expect.arrayContaining(expectedSignals));
    expect(validateResultInvariants(result)).toEqual([]);
  });

  it("does not treat a stated salary as a fee", () => {
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content: "فرصة عمل في شركة، الأجر 5000 درهم شهريا" });

    expect(result.signals.map((signal) => signal.signal_id)).not.toContain("SIG-024");
  });

  it("keeps parcel fee scams on the existing payment rule, not the job rule", () => {
    const result = analyzeRequest({
      input_type: "INPUT-TEXT",
      content: "Votre colis Amana est bloqué, payez 12 DH de frais: http://amana-livraison.top"
    });

    expect(result.signals.map((signal) => signal.signal_id)).not.toContain("SIG-024");
  });

  it("does not score awareness content that warns about recruitment fees", () => {
    const result = analyzeRequest({
      input_type: "INPUT-TEXT",
      content: "رد البال: المشغّل الحقيقي ما كيطلبش منك الفلوس، ما تخلّصش رسوم التسجيل فإعلان توظيف"
    });

    expect(result.signals).toEqual([]);
  });
});

describe("typosquatted look-alike domains", () => {
  const flagged = (url: string) =>
    analyzeRequest({ input_type: "INPUT-URL", url }).signals.some((s) => s.signal_id === "SIG-007" && s.severity >= 5);

  it("catches swapped, missing, doubled or digit-for-letter names", () => {
    expect(flagged("https://attijariwafabnak.com/login")).toBe(true);
    expect(flagged("https://jurnia-ma.shop")).toBe(true);
    expect(flagged("http://c1hbank.ma.verify-account.net")).toBe(true);
    expect(flagged("https://cashpluss.ma")).toBe(true);
    expect(flagged("https://wafacsh.com/retrait")).toBe(true);
  });

  it("leaves official sites and ordinary names alone", () => {
    expect(flagged("https://www.attijariwafabank.com")).toBe(false);
    expect(flagged("https://www.jumia.ma/")).toBe(false);
    expect(flagged("https://www.wikipedia.org")).toBe(false);
    expect(flagged("https://media.ma")).toBe(false);
    expect(flagged("https://www.bankofamerica.com")).toBe(false);
    expect(flagged("https://jumbo.ma")).toBe(false);
  });

  it("measures edits including adjacent swaps", () => {
    expect(editDistance("bank", "bnak")).toBe(1);
    expect(normalizeLookalike("c1hbank")).toBe("cihbank");
    expect(normalizeLookalike("jurnia")).toBe("jumia");
  });
});

