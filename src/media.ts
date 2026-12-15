import { isIP } from "node:net";
import { ToolError } from "./tooling.js";

const MAX_BYTES = 8 * 1024 * 1024;

function assertPublicHttpUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new ToolError("Only http(s) URLs are supported.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const privateIpv4 = /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".internal") ||
    (isIP(host) === 4 && privateIpv4.test(host)) ||
    (isIP(host) === 6 && (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")))
  ) {
    throw new ToolError("URLs pointing to local or private addresses are refused.");
  }
  return url;
}

/** Downloads a public image/audio URL and returns it as a data URI, as expected by several Discord endpoints. */
export async function urlToDataUri(rawUrl: string): Promise<string> {
  const url = assertPublicHttpUrl(rawUrl);
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new ToolError(`Could not download ${url.href}: HTTP ${response.status}.`);

  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) throw new ToolError("File is larger than 8 MB.");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new ToolError("File is larger than 8 MB.");

  const mime = response.headers.get("content-type")?.split(";")[0]?.trim() || "application/octet-stream";
  return `data:${mime};base64,${bytes.toString("base64")}`;
}
