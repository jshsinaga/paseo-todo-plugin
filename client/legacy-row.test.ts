import { describe, expect, it } from "vitest";
import { LegacyTodoRow } from "./legacy-row";

describe("LegacyTodoRow", () => {
  it("renders nothing for old timeline rows", () => {
    expect(LegacyTodoRow()).toBeNull();
  });
});
