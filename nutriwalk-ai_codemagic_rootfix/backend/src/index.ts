import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import { mealsRouter } from "./routes/meals.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/v1/meals", mealsRouter);

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`Backend on http://localhost:${port}`));
