import assert from "node:assert/strict";
import { test } from "node:test";
import { urlToDataUri } from "../dist/media.js";

test("media downloads refuse non-http schemes and private addresses", async () => {
  for (const url of [
    "file:///etc/passwd",
    "ftp://example.com/a.png",
    "http://localhost/a.png",
    "http://127.0.0.1/a.png",
    "http://10.0.0.5/a.png",
    "http://192.168.1.2/a.png",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/a.png",
    "not a url",
  ]) {
    await assert.rejects(urlToDataUri(url), undefined, url);
  }
});
