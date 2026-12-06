import { describe, expect, it } from "vitest";
import { pagePath } from "../src/data/paths";

describe("pagePath", () => {
  it("gives the same path in development and in the file-format build", () => {
    expect(pagePath("/docs/data.html")).toBe("/docs/data");
    expect(pagePath("/docs/data")).toBe("/docs/data");
    expect(pagePath("/sonaveeb.html")).toBe("/sonaveeb");
    expect(pagePath("/index.html")).toBe("/");
    expect(pagePath("/")).toBe("/");
    expect(pagePath("/docs/")).toBe("/docs");
  });
});
