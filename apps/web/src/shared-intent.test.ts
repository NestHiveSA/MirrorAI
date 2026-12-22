import { describe, expect, it, vi } from "vitest";
import { SHARE_EVENT, type ShareTarget, consumePendingShare, listenForShares, splitShared } from "./shared-intent";

describe("splitShared", () => {
  it("puts a lone link in the link box", () => {
    expect(splitShared("https://bit.ly/abc123")).toEqual({ content: "", url: "https://bit.ly/abc123" });
  });

  it("keeps the message and extracts the first link", () => {
    const shared = "مبروك ربحت جائزة! ادخل هنا: https://cadeau-maroc.top/win. بسرعة";
    expect(splitShared(shared)).toEqual({ content: shared, url: "https://cadeau-maroc.top/win" });
  });

  it("treats a bare domain as a link", () => {
    expect(splitShared("poste-maroc-colis.xyz")).toEqual({ content: "", url: "poste-maroc-colis.xyz" });
  });

  it("keeps plain text without links as a message", () => {
    expect(splitShared("  عطيني الكود اللي وصلك  ")).toEqual({ content: "عطيني الكود اللي وصلك", url: "" });
  });

  it("caps very long shares", () => {
    expect(splitShared("a ".repeat(6000)).content.length).toBeLessThanOrEqual(5000);
  });
});

describe("pending share delivery", () => {
  it("consumes the pending text once", () => {
    const fake = Object.assign(new EventTarget(), { __mirrorShared: "hello" }) as ShareTarget;
    expect(consumePendingShare(fake)).toBe("hello");
    expect(consumePendingShare(fake)).toBeNull();
  });

  it("delivers text that arrives through the event", () => {
    const target = new EventTarget() as ShareTarget;
    const onText = vi.fn();
    const stop = listenForShares(onText, target);
    target.__mirrorShared = "https://example.top";
    target.dispatchEvent(new Event(SHARE_EVENT));
    stop();
    expect(onText).toHaveBeenCalledWith("https://example.top");
  });
});
