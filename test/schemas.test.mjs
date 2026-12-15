import assert from "node:assert/strict";
import { test } from "node:test";
import { embedSchema, hexColor, parseHexColor, snowflake, toApiEmbed } from "../dist/schemas.js";

test("snowflakes must be 17 to 20 digits", () => {
  assert.ok(snowflake.safeParse("123456789012345678").success);
  for (const bad of ["", "123", "12345678901234567890123", "abc456789012345678", "1234567890123456a"]) {
    assert.ok(!snowflake.safeParse(bad).success, bad);
  }
});

test("hex colors parse with or without #", () => {
  assert.ok(hexColor.safeParse("#5865F2").success);
  assert.ok(!hexColor.safeParse("blue").success);
  assert.equal(parseHexColor("#5865F2"), 0x5865f2);
  assert.equal(parseHexColor("ff0000"), 0xff0000);
});

test("embeds convert to the API shape", () => {
  const embed = embedSchema.parse({ title: "Hello", description: "World", color: "#00ff00" });
  const api = toApiEmbed(embed);
  assert.equal(api.title, "Hello");
  assert.equal(api.color, 0x00ff00);
});
