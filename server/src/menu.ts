import { Router } from "express";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const menu: { code: string }[] = JSON.parse(
  readFileSync(join(__dirname, "..", "data", "menu.json"), "utf8"),
);

export const menuRouter = Router();

menuRouter.get("/:code", (req, res) => {
  const item = menu.find((m) => m.code === req.params.code.toUpperCase());
  if (!item) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json(item);
});
