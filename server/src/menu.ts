import { Router } from "express";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const menu: { code: string; shack: string; section: string; price: number | null; happyHourPrice: number | null }[] = JSON.parse(
  readFileSync(join(__dirname, "..", "data", "menu.json"), "utf8"),
);

export const menuRouter = Router();

menuRouter.get("/:code", (req, res) => {
  const code = req.params.code.toUpperCase();
  const matches = menu.filter((m) => m.code === code);
  if (matches.length === 0) {
    res.status(404).json({ error: "not found" });
    return;
  }
  if (matches.length === 1) {
    res.json(matches[0]);
    return;
  }
  // Repeated code: show every row until the client confirms which is right.
  res.json({ code, duplicateCode: true, records: matches });
});

export const outletRouter = Router();
outletRouter.get("/:id/menu", (req, res) => {
  const items = menu.filter((m) => m.shack === req.params.id.toUpperCase());
  if (items.length === 0) {
    res.status(404).json({ error: "not found" });
    return;
  }
  // Happy hour is 4.00 to 6.59 pm India time, bar items only.
  const hour = new Date(Date.now() + 330 * 60_000).getUTCHours();
  const happyNow = hour >= 16 && hour < 19;
  // On sale means it has a price. A repeated code is listed once.
  const onSale = new Map(
    items
      .filter((m) => m.price !== null)
      .map((m) => {
        const happyHour = happyNow && m.section === "BAR" && m.happyHourPrice !== null;
        return [m.code, { ...m, priceNow: happyHour ? m.happyHourPrice : m.price, happyHour }];
      }),
  );
  res.json([...onSale.values()]);
});
