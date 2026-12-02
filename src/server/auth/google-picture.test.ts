import { test } from "node:test";
import assert from "node:assert/strict";
import { googlePicture, missingPicture } from "./google-picture.ts";

const PICTURE = "https://lh3.googleusercontent.com/a/photo=s96-c";

test("googlePicture reads the https picture from a Google profile", () => {
  assert.equal(googlePicture("google", { picture: PICTURE }), PICTURE);
});

test("googlePicture ignores other providers and missing or unsafe pictures", () => {
  assert.equal(googlePicture("credentials", { picture: PICTURE }), null);
  assert.equal(googlePicture(undefined, { picture: PICTURE }), null);
  assert.equal(googlePicture("google", undefined), null);
  assert.equal(googlePicture("google", { picture: 42 }), null);
  assert.equal(googlePicture("google", { picture: "http://example.com/a.png" }), null);
  assert.equal(googlePicture("google", { picture: "javascript:alert(1)" }), null);
  assert.equal(googlePicture("google", { picture: `https://example.com/${"a".repeat(2048)}` }), null);
});

test("missingPicture fills the picture only when the user has none", () => {
  assert.equal(missingPicture(null, "google", { picture: PICTURE }), PICTURE);
  assert.equal(missingPicture("", "google", { picture: PICTURE }), PICTURE);
  assert.equal(missingPicture(undefined, "google", { picture: PICTURE }), PICTURE);
  assert.equal(missingPicture("https://example.com/own.png", "google", { picture: PICTURE }), null);
  assert.equal(missingPicture(null, "credentials", { picture: PICTURE }), null);
});
