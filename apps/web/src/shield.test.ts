import { describe, expect, it } from "vitest";
import { checkLink, checklists, scoreChecklist } from "./shield";

const ids = (raw: string) => {
  const r = checkLink(raw);
  return r.ok ? r.findings.map((f) => f.id) : [];
};

describe("checkLink", () => {
  it("rejects empty and non-web input", () => {
    expect(checkLink("  ")).toEqual({ ok: false, reason: "empty" });
    expect(checkLink("hello")).toEqual({ ok: false, reason: "invalid" });
    expect(checkLink("ftp://files.example.ma")).toEqual({ ok: false, reason: "invalid" });
  });

  it("flags plain http as high risk", () => {
    const r = checkLink("http://example-shop.ma/pay");
    expect(r.ok && r.level).toBe("high");
    expect(ids("http://example-shop.ma/pay")).toContain("http");
  });

  it("notes a missing scheme without calling it dangerous", () => {
    const r = checkLink("example.ma");
    expect(r.ok && r.level).toBe("low");
    expect(ids("example.ma")).toEqual(["noScheme"]);
  });

  it("flags IP hosts, @ tricks and punycode", () => {
    expect(ids("https://192.168.10.5/login")).toContain("ip");
    expect(ids("https://www.cihbank.ma@evil-site.com/")).toContain("userinfo");
    expect(ids("https://xn--pple-43d.com")).toContain("punycode");
  });

  it("flags link shorteners and odd ports", () => {
    expect(ids("https://bit.ly/3abcde")).toContain("shortener");
    expect(ids("https://example.ma:8080/")).toContain("port");
  });

  it("uses the risk engine for look-alike institutions", () => {
    const r = checkLink("https://barid-ma-colis.top/verify");
    expect(r.ok && r.level).toBe("high");
    expect(ids("https://barid-ma-colis.top/verify")).toContain("lookalike");
  });

  it("does not raise false alarms on an ordinary https address", () => {
    const r = checkLink("https://www.example.ma/about");
    expect(r.ok && r.level).toBe("none");
    expect(r.ok && r.findings).toEqual([]);
  });

  it("marks a listed official site as good, never as a risk", () => {
    const r = checkLink("https://www.barid.ma");
    expect(r.ok && r.level).toBe("none");
    expect(ids("https://www.barid.ma")).toEqual(["official"]);
  });
});

describe("scoreChecklist", () => {
  const phone = checklists.find((l) => l.id === "phone")!;

  it("has bilingual questions and fixes for every item", () => {
    for (const list of checklists) {
      for (const item of list.items) {
        expect(item.q.ar && item.q.fr && item.fix.ar && item.fix.fr).toBeTruthy();
      }
    }
  });

  it("scores all-yes as strong with nothing to fix", () => {
    const answers = Object.fromEntries(phone.items.map((i) => [i.id, "yes" as const]));
    const s = scoreChecklist(phone, answers);
    expect(s).toMatchObject({ percent: 100, level: "strong", unsure: 0 });
    expect(s.toFix).toEqual([]);
  });

  it("counts unsure as not protected and lists heavy fixes first", () => {
    const answers = Object.fromEntries(phone.items.map((i) => [i.id, "unsure" as const]));
    const s = scoreChecklist(phone, answers);
    expect(s).toMatchObject({ percent: 0, level: "weak", unsure: phone.items.length });
    expect(s.toFix[0]!.weight).toBe(3);
    expect(s.toFix[s.toFix.length - 1]!.weight).toBe(1);
  });

  it("weights items, so missing a critical one costs more", () => {
    const allYes = Object.fromEntries(phone.items.map((i) => [i.id, "yes" as const]));
    const noLock = scoreChecklist(phone, { ...allYes, lock: "no" }).percent;
    const noBackup = scoreChecklist(phone, { ...allYes, backup: "no" }).percent;
    expect(noLock).toBeLessThan(noBackup);
  });
});
