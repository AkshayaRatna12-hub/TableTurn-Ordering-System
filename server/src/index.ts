import { menuRouter, outletRouter } from "./menu";
import express from "express";

const app = express();
app.use("/api/v1/menu", menuRouter);
app.use("/api/v1/outlets", outletRouter);
const port = Number(process.env.PORT) || 3000;

app.get(["/health", "/api/v1/health"], (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.listen(port, "0.0.0.0", () => console.log(`Running on ${port}`));
