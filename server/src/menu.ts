import { Router } from "express";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const menu: { code: string; shack: string }[] = JSON.parse(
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
  res.json(items);
});
