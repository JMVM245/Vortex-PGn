import { randomBytes } from "node:crypto";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateProductKey() {
  const groups: string[] = [];
  for (let groupIndex = 0; groupIndex < 4; groupIndex += 1) {
    const bytes = randomBytes(5);
    let group = "";
    for (let i = 0; i < 5; i += 1) group += alphabet[bytes[i] % alphabet.length];
    groups.push(group);
  }
  return `VRTX-${groups.join("-")}`;
}

export function normalizeProductKey(input: string) {
  const raw = input.trim().toUpperCase();
  const compact = raw.replace(/[^A-Z0-9]/g, "");
  if (/^VRTX[A-Z0-9]{20}$/.test(compact)) {
    return `VRTX-${compact.slice(4, 9)}-${compact.slice(9, 14)}-${compact.slice(14, 19)}-${compact.slice(19, 24)}`;
  }
  return raw;
}
