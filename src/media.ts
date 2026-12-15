import { type LookupAddress, lookup } from "node:dns";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP } from "node:net";
import { ToolError } from "./tooling.js";

const MAX_BYTES = 8 * 1024 * 1024;

const NON_PUBLIC = new BlockList();
for (const [network, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  NON_PUBLIC.addSubnet(network, bits, "ipv4");
}
for (const [network, bits] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  NON_PUBLIC.addSubnet(network, bits, "ipv6");
}

/** The IPv4 address hidden in an IPv6 one (mapped, NAT64 or 6to4), or undefined. */
function embeddedIpv4(address: string): string | undefined {
  const groups = expandIpv6(address);
  if (!groups) return undefined;
  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups as [number, number, number, number, number, number, number, number];
  const mapped = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff;
  const nat64 = g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0;
  if (mapped || nat64) return `${g6 >> 8}.${g6 & 255}.${g7 >> 8}.${g7 & 255}`;
  if (g0 === 0x2002) return `${g1 >> 8}.${g1 & 255}.${g2 >> 8}.${g2 & 255}`;
  return undefined;
}

function expandIpv6(address: string): number[] | undefined {
  let text = address.toLowerCase();
  const dotted = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(text);
  if (dotted) {
    const [, a, b, c, d] = dotted.map(Number) as [number, number, number, number, number];
    text = `${text.slice(0, dotted.index)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head = "", tail, extra] = text.split("::");
  if (extra !== undefined) return undefined;
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const missing = 8 - left.length - right.length;
  if (tail === undefined ? left.length !== 8 : missing < 1) return undefined;
  const all = [...left, ...(tail === undefined ? [] : Array(missing).fill("0")), ...right].map((part) =>
    Number.parseInt(part, 16),
  );
  return all.length === 8 && all.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffff) ? all : undefined;
}

/** True for addresses that are not on the public internet (private, loopback, link-local, carrier-grade NAT...). */
export function isNonPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return NON_PUBLIC.check(address, "ipv4");
  if (family !== 6) return true;
  const hidden = embeddedIpv4(address);
  if (hidden) return NON_PUBLIC.check(hidden, "ipv4");
  return NON_PUBLIC.check(address, "ipv6");
}

function assertPublicHttpUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new ToolError("Only http(s) URLs are supported.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".internal") ||
    host.endsWith(".local") ||
    (isIP(host) !== 0 && isNonPublicAddress(host))
  ) {
    throw new ToolError("URLs pointing to local or private addresses are refused.");
  }
  return url;
}

/** DNS lookup that refuses non-public answers at connection time, so a name cannot be re-pointed after the check. */
function publicLookup(
  hostname: string,
  options: { all?: boolean },
  callback: (error: Error | null, address: string | LookupAddress[], family?: number) => void,
): void {
  lookup(hostname, { all: true }, (error, addresses) => {
    if (error) return callback(error, "");
    if (addresses.length === 0 || addresses.some((entry) => isNonPublicAddress(entry.address))) {
      return callback(new ToolError("URLs pointing to local or private addresses are refused."), "");
    }
    const [first] = addresses;
    if (options.all || !first) return callback(null, addresses);
    return callback(null, first.address, first.family);
  });
}

export interface Download {
  readonly bytes: Buffer;
  readonly mime: string;
  readonly name: string;
}

/** Downloads a public http(s) file: no redirects, a size cap, a timeout, and no private addresses. */
export function downloadPublicFile(rawUrl: string): Promise<Download> {
  const url = assertPublicHttpUrl(rawUrl);
  const send = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise<Download>((resolve, reject) => {
    const request = send(
      url,
      { lookup: publicLookup as never, timeout: 15_000, headers: { "user-agent": "discord-mcp" } },
      (response) => {
        const status = response.statusCode ?? 0;
        if (status < 200 || status >= 300) {
          response.resume();
          const redirect = status >= 300 && status < 400 ? " (redirects are not followed)" : "";
          return reject(new ToolError(`Could not download ${url.href}: HTTP ${status}${redirect}.`));
        }
        if (Number(response.headers["content-length"] ?? 0) > MAX_BYTES) {
          response.destroy();
          return reject(new ToolError("File is larger than 8 MB."));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            response.destroy();
            return reject(new ToolError("File is larger than 8 MB."));
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          const mime = String(response.headers["content-type"] ?? "")
            .split(";")[0]
            ?.trim();
          const name = decodeURIComponent(url.pathname.split("/").filter(Boolean).at(-1) ?? "file");
          resolve({ bytes: Buffer.concat(chunks), mime: mime || "application/octet-stream", name });
        });
        response.on("error", reject);
      },
    );
    request.on("timeout", () => request.destroy(new ToolError(`Downloading ${url.href} took too long.`)));
    request.on("error", (error) =>
      reject(error instanceof ToolError ? error : new ToolError(`Could not download ${url.href}: ${error.message}`)),
    );
    request.end();
  });
}

/** Downloads a public image/audio URL and returns it as a data URI, as expected by several Discord endpoints. */
export async function urlToDataUri(rawUrl: string): Promise<string> {
  const { bytes, mime } = await downloadPublicFile(rawUrl);
  return `data:${mime};base64,${bytes.toString("base64")}`;
}
