import express, { Router } from "express";
import { Prisma, PrismaClient, OrderStatus } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCaller } from "./access";
import { MenuItem, priceLine } from "./pricing";

const menu: MenuItem[] = JSON.parse(
  readFileSync(join(__dirname, "..", "..", "data", "menu.json"), "utf8"),
);

// Temporary, until the companies and outlets tables are built.
const OUTLETS: Record<string, string> = {
  CALANGUTE: "sunset",
  BAGA: "sunset",
  ANJUM: "sunset",
  MORJIM: "sunset",
};
const STAFF_SOURCES = ["counter", "captain", "order_desk"];
const NEXT: Record<OrderStatus, OrderStatus | null> = {
  PLACED: "PREPARING",
  PREPARING: "READY",
  READY: "SERVED",
  SERVED: null,
};

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
export const ordersRouter = Router();
ordersRouter.use(express.json());

const include = { tab: true, lines: { orderBy: { position: "asc" as const } } };
type FullOrder = Prisma.OrderGetPayload<{ include: typeof include }>;

function show(order: FullOrder) {
  let subtotal = 0;
  let gst = 0;
  const lines = order.lines.map((l) => {
    subtotal += l.unitPricePaise * l.quantity;
    gst += l.gstPaise;
    return {
      code: l.code,
      name: l.name,
      station: l.station,
      quantity: l.quantity,
      unitPrice: l.unitPricePaise / 100,
      happyHour: l.happyHour,
      gstRate: l.gstRate,
      gst: l.gstPaise / 100,
      orderedAt: l.orderedAt,
    };
  });
  return {
    id: order.id,
    tabId: order.tabId,
    outletId: order.tab.outletId,
    place: order.tab.place,
    source: order.source,
    status: order.status,
    lines,
    subtotal: subtotal / 100,
    gst: gst / 100,
    total: (subtotal + gst) / 100,
  };
}

async function openTab(companyId: string, outletId: string, place: string) {
  const where = { companyId, outletId, place, closedAt: null };
  const found = await prisma.tab.findFirst({ where });
  if (found) return found;
  try {
    return await prisma.tab.create({ data: { companyId, outletId, place } });
  } catch (error) {
    // Two orders arrived together and the other one created the tab first.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return prisma.tab.findFirstOrThrow({ where });
    }
    throw error;
  }
}

ordersRouter.post("/", async (req, res) => {
  const caller = getCaller(req);
  if (!caller) return void res.status(401).json({ error: "not signed in" });

  const { outletId, place, source, items } = req.body ?? {};
  const fail = (message: string, code = 400) => void res.status(code).json({ error: message });

  if (typeof outletId !== "string" || !Object.hasOwn(OUTLETS, outletId) || OUTLETS[outletId] !== caller.companyId) {
    return fail("not found", 404);
  }
  if (typeof place !== "string" || !/^[TS][1-9]\d?$/.test(place)) return fail("place must look like T4 or S12");
  if (caller.kind === "guest") {
    if (source !== "table_qr" || outletId !== caller.outletId || place !== caller.place) {
      return fail("this QR code is for another table", 403);
    }
  } else if (!STAFF_SOURCES.includes(source)) {
    return fail("source must be counter, captain or order_desk");
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) return fail("send 1 to 50 items");

  const now = new Date();
  const lines = [];
  for (const [position, line] of items.entries()) {
    const quantity = line?.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return fail("quantity must be a whole number from 1 to 50");
    }
    const item = menu.find((m) => m.code === line.code && m.shack === outletId);
    if (!item) return fail(`unknown item for this outlet: ${line.code}`);
    if (item.price === null || item.station === null || item.gstRate === null) {
      return fail(`item cannot be ordered yet: ${item.code}`);
    }
    lines.push({
      position,
      code: item.code,
      name: item.name,
      station: item.station.toLowerCase(),
      quantity,
      orderedAt: now,
      ...priceLine(item, quantity, now),
    });
  }

  const tab = await openTab(caller.companyId, outletId, place);
  const order = await prisma.order.create({
    data: { tabId: tab.id, companyId: caller.companyId, source, createdAt: now, lines: { create: lines } },
    include,
  });
  res.status(201).json(show(order));
});

ordersRouter.get("/:id", async (req, res) => {
  const caller = getCaller(req);
  if (!caller) return void res.status(401).json({ error: "not signed in" });
  const order = await prisma.order.findFirst({
    where: {
      id: req.params.id,
      companyId: caller.companyId,
      // A guest sees only orders on the open tab of their own table.
      ...(caller.kind === "guest" && {
        tab: { outletId: caller.outletId, place: caller.place, closedAt: null },
      }),
    },
    include,
  });
  if (!order) return void res.status(404).json({ error: "not found" });
  res.json(show(order));
});

ordersRouter.post("/:id/status", async (req, res) => {
  const caller = getCaller(req);
  if (!caller) return void res.status(401).json({ error: "not signed in" });
  if (caller.kind !== "staff") return void res.status(403).json({ error: "staff only" });

  const where = { id: req.params.id, companyId: caller.companyId };
  const order = await prisma.order.findFirst({ where });
  if (!order) return void res.status(404).json({ error: "not found" });

  const next = NEXT[order.status];
  if (!next || req.body?.status !== next) {
    return void res.status(409).json({ error: `illegal move from ${order.status}` });
  }
  // Matching the old status stops two people moving the same order at once.
  const moved = await prisma.order.updateMany({
    where: { ...where, status: order.status },
    data: { status: next },
  });
  if (moved.count === 0) return void res.status(409).json({ error: "order already moved" });
  res.json(show(await prisma.order.findFirstOrThrow({ where, include })));
});
