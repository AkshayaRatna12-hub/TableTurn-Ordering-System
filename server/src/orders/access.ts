import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request } from "express";

// Temporary access check until staff login is built.
export type Caller =
  | { kind: "staff"; companyId: string }
  | { kind: "guest"; companyId: string; outletId: string; place: string };

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function sign(text: string) {
  return createHmac("sha256", process.env.QR_SECRET!).update(text).digest("base64url");
}

// The token printed inside a table's QR code.
export function tableToken(companyId: string, outletId: string, place: string) {
  const data = Buffer.from(JSON.stringify([companyId, outletId, place])).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function getCaller(req: Request): Caller | null {
  const key = req.get("x-staff-key");
  if (key) {
    // STAFF_KEYS looks like: a-long-secret:sunset,another-secret:othercompany
    for (const pair of (process.env.STAFF_KEYS ?? "").split(",")) {
      const [secret, companyId] = pair.split(":");
      if (secret && companyId && same(key, secret)) return { kind: "staff", companyId };
    }
    return null;
  }
  const token = req.get("x-table-token");
  if (token && process.env.QR_SECRET) {
    const [data, signature] = token.split(".");
    if (!data || !signature || !same(signature, sign(data))) return null;
    const [companyId, outletId, place] = JSON.parse(Buffer.from(data, "base64url").toString());
    return { kind: "guest", companyId, outletId, place };
  }
  return null;
}
