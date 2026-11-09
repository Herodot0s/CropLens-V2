import { describe, it, expect } from "vitest";
import { resolveAdvisorySource } from "@/lib/advisory";

describe("resolveAdvisorySource", () => {
  it("returns standard when advisorySource is null", () => {
    expect(resolveAdvisorySource({ advisorySource: null })).toBe("standard");
  });

  it("returns standard when advisorySource is undefined", () => {
    expect(resolveAdvisorySource({})).toBe("standard");
  });

  it("returns the exact advisorySource when present", () => {
    expect(resolveAdvisorySource({ advisorySource: "specimen" })).toBe("specimen");
    expect(resolveAdvisorySource({ advisorySource: "pending" })).toBe("pending");
    expect(resolveAdvisorySource({ advisorySource: "standard" })).toBe("standard");
    expect(resolveAdvisorySource({ advisorySource: "none" })).toBe("none");
  });
});
