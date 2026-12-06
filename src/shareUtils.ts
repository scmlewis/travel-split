import type { Group } from "./types";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressBytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream === "undefined") return input;
  const stream = new Blob([new Uint8Array(input)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function decompressBytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") return input;
  const stream = new Blob([new Uint8Array(input)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

function isValidGroup(obj: unknown): obj is Group {
  if (!obj || typeof obj !== "object") return false;
  const g = obj as Record<string, unknown>;
  return (
    typeof g.id === "string" &&
    typeof g.name === "string" &&
    typeof g.baseCurrency === "string" &&
    Array.isArray(g.members) &&
    Array.isArray(g.expenses)
  );
}

export async function encodeTripToHash(trip: Group): Promise<string> {
  const json = JSON.stringify(trip);
  const raw = new TextEncoder().encode(json);
  try {
    const compressed = await compressBytes(raw);
    const prefix = typeof CompressionStream !== "undefined" ? "z." : "p.";
    return `#share=${prefix}${toBase64Url(compressed)}`;
  } catch {
    return `#share=p.${toBase64Url(raw)}`;
  }
}

export async function decodeTripFromHash(hash: string): Promise<Group | null> {
  if (!hash.startsWith("#share=")) return null;
  const payload = hash.slice("#share=".length);
  if (!payload) return null;

  try {
    let bytes: Uint8Array;
    if (payload.startsWith("z.")) {
      bytes = await decompressBytes(fromBase64Url(payload.slice(2)));
    } else if (payload.startsWith("p.")) {
      bytes = fromBase64Url(payload.slice(2));
    } else {
      bytes = fromBase64Url(payload);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (!isValidGroup(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function buildShareUrl(trip: Group): Promise<string> {
  const hash = await encodeTripToHash(trip);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${hash}`;
}
