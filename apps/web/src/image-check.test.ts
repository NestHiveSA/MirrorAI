import { describe, expect, it } from "vitest";
import { analyzeRequest } from "@mirrorai/risk-engine";
import { cleanExtractedText, verificationSteps } from "./image-check";

describe("cleanExtractedText", () => {
  it("drops empty and one-character lines and collapses spaces", () => {
    expect(cleanExtractedText("إعلان   عن توظيف\n|\n\n  خلص 300 درهم  ")).toBe("إعلان عن توظيف\nخلص 300 درهم");
  });
});

describe("verificationSteps", () => {
  it("points a job offer to the company register and ANAPEC", () => {
    const text = "إعلان عن توظيف عمال، خلص 300 درهم ديال التسجيل، تواصل واتساب";
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content: text });
    const ids = verificationSteps(text, result, "ar").map((step) => step.id);

    expect(ids).toEqual(expect.arrayContaining(["company", "jobs", "no-trace", "report"]));
  });

  it("links to the official site of a cited institution", () => {
    const text = "Votre colis Amana est bloqué, payez 12 DH de frais";
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content: text });
    const steps = verificationSteps(text, result, "fr");

    expect(steps.some((step) => step.url === "https://barid.ma")).toBe(true);
  });

  it("never calls a company a fraud", () => {
    const text = "Offre d'emploi, frais de dossier 500 DH, contact WhatsApp";
    const result = analyzeRequest({ input_type: "INPUT-TEXT", content: text });
    const wording = [...verificationSteps(text, result, "ar"), ...verificationSteps(text, result, "fr")]
      .map((step) => step.text)
      .join(" ");

    expect(wording).not.toMatch(/شركة محتالة|نصاب|est une arnaque|escroc/i);
  });

  it("always offers the reporting step", () => {
    expect(verificationSteps("سلام", null, "ar").at(-1)?.id).toBe("report");
  });
});
