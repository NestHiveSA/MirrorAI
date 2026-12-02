import { describe, expect, it } from "vitest";
import { forms, logicScore, scoreDims } from "./assess";

describe("assessment forms", () => {
  it("has the three paper forms with Arabic and French wording", () => {
    expect(forms.map((f) => f.id)).toEqual(["profile", "creative", "logic"]);
    for (const form of forms) {
      for (const q of form.questions) {
        expect(q.prompt.ar && q.prompt.fr).toBeTruthy();
        q.options?.forEach((o) => expect(o.label.ar && o.label.fr).toBeTruthy());
      }
    }
  });

  it("scores the profile dimensions from 0 to 100", () => {
    const profile = forms[0]!;
    const best = profile.questions.map((q) => (q.options ? q.options.length - 1 : null));
    expect(scoreDims(profile, best).every((d) => d.percent === 100)).toBe(true);
  });

  it("counts right answers in the logic form", () => {
    const logic = forms[2]!;
    expect(logicScore(logic, logic.questions.map((q) => q.answer ?? null))).toBe(10);
  });
});
