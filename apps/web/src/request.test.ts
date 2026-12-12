import { describe, expect, it } from "vitest";
import { buildRequestBody } from "./request";

describe("buildRequestBody", () => {
  it("sends a link on its own as a URL check", () => {
    expect(buildRequestBody("  ", " https://example.ma ")).toEqual({ input_type: "INPUT-URL", url: "https://example.ma" });
  });

  it("combines a message and a link", () => {
    expect(buildRequestBody("رسالة", "https://example.ma")).toEqual({
      input_type: "INPUT-MIXED",
      content: "رسالة",
      url: "https://example.ma"
    });
  });

  it("sends a message without a link as text", () => {
    expect(buildRequestBody(" رسالة ", "")).toEqual({ input_type: "INPUT-TEXT", content: "رسالة" });
  });
});
