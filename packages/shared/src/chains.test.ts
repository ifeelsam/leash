import { expect, test } from "vitest";
import { ensCoinType, hederaTestnet, tachiSignet } from "./chains";

test("ensip-11 coin types match research.md", () => {
  expect(ensCoinType(hederaTestnet.id)).toBe(2147483944);
  expect(ensCoinType(tachiSignet.id)).toBe(3561179209);
});
