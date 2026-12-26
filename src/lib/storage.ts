import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { get, put } from "@vercel/blob";

const localPrefix = "local:";

export function blobStorageReady() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function storageRoot() {
  const configured = process.env.PRIVATE_STORAGE_PATH?.trim() || "./storage/private";
  return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
}

function safeRelativePath(relative: string) {
  const normalized = relative.replace(/\\/g, "/").replace(/^\/+/, "");
  const parts = normalized.split("/");
  if (!normalized || parts.some((part) => !part || part === "." || part === "..")) throw new Error("INVALID_STORAGE_PATH");
  return normalized;
}

export async function savePrivateFile(prefix: string, data: Uint8Array, contentType: string, extension: string) {
  const safePrefix = safeRelativePath(prefix);
  const pathname = `${safePrefix}/${randomUUID()}.${extension}`;
  if (blobStorageReady()) {
    const blob = await put(pathname, Buffer.from(data), { access: "private", contentType, addRandomSuffix: false });
    return blob.pathname;
  }
  const destination = path.join(storageRoot(), ...pathname.split("/"));
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, data);
  return `${localPrefix}${pathname}`;
}

export type PrivateFileContent = {
  body: Uint8Array | ReadableStream<Uint8Array>;
  contentType: string | null;
  size: number | null;
};

export async function readPrivateFile(storageKey: string): Promise<PrivateFileContent | null> {
  if (storageKey.startsWith(localPrefix)) {
    try {
      const relative = safeRelativePath(storageKey.slice(localPrefix.length));
      const file = await readFile(path.join(storageRoot(), ...relative.split("/")));
      return { body: new Uint8Array(file), contentType: null, size: file.byteLength };
    } catch {
      return null;
    }
  }
  if (!blobStorageReady()) return null;
  try {
    const result = await get(storageKey, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return { body: result.stream, contentType: result.blob.contentType, size: result.blob.size };
  } catch {
    return null;
  }
}
