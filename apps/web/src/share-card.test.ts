import { describe, expect, it } from "vitest";
import type { AnalysisResult } from "@mirrorai/shared";
import { SLOGAN, bandFor, shareCardContent } from "./share-card";

function result(level: AnalysisResult["risk_level"], signalIds: string[]): AnalysisResult {
  return {
    analysis_id: "t",
    input_type: "INPUT-TEXT",
    risk_score: 80,
    risk_level: level,
    confidence: "MEDIUM",
    risk_categories: [],
    signals: signalIds.map((signal_id) => ({
      signal_id,
      severity: 4,
      confidence: "HIGH",
      evidence: "0612345678 https://secret.example",
      source: "RULE",
      explanation: ""
    })),
    evidence: [],
    summary: "",
    explanation: "",
    recommended_actions: [],
    limitations: [],
    ai_status: "NOT_USED"
  } as unknown as AnalysisResult;
}

describe("share card", () => {
  it("maps risk levels to colour bands", () => {
    expect(bandFor(result("CRITICAL", ["x"]))).toBe("high");
    expect(bandFor(result("MODERATE", ["x"]))).toBe("caution");
    expect(bandFor(result("HIGH", []))).toBe("low");
  });

  it("never carries the checked content, links or numbers", () => {
    const card = shareCardContent(result("HIGH", ["x"]), "ar");
    const all = Object.values(card).join(" ");
    expect(all).not.toContain("0612345678");
    expect(all).not.toContain("secret.example");
    expect(card.slogan).toBe(SLOGAN.ar);
  });

  it("does not promise safety when nothing was found", () => {
    const card = shareCardContent(result("LOW", []), "fr");
    expect(card.summary).toContain("pas forcément");
  });
});
