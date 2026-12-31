import express from "express";
import { menuRouter, outletRouter } from "./menu";
import { ordersRouter } from "./orders/routes";

export const app = express();
app.use("/api/v1/menu", menuRouter);
app.use("/api/v1/outlets", outletRouter);
app.use("/api/v1/orders", ordersRouter);

app.get(["/health", "/api/v1/health"], (_req, res) => {
  res.status(200).json({ status: "ok" });
});
