import express from "express";
import multer from "multer";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { createSignedUploadUrl, downloadPhotoBytes } from "../services/storage.js";
import { runProvider } from "../services/providerRunner.js";
import { normalizeItems } from "../services/normalizer.js";

export const mealsRouter = express.Router();

const upload = multer({
  limits: { fileSize: 6 * 1024 * 1024 }, // 6MB
});

const UploadUrlReq = z.object({
  contentType: z.string().min(3).default("image/jpeg"),
});

mealsRouter.post("/upload-url", requireAuth, rateLimit, async (req, res) => {
  const parsed = UploadUrlReq.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const userId = req.user.id;
  const out = await createSignedUploadUrl({ userId, contentType: parsed.data.contentType });
  return res.json(out);
});

mealsRouter.post("/analyze-upload", requireAuth, rateLimit, upload.single("image"), async (req, res) => {
  try {
    const locale = String(req.body?.locale ?? "en");
    const file = req.file;
    if (!file) return res.status(400).json({ error: "Missing image file field 'image'" });

    const bytes = file.buffer as Buffer;
    const contentType = file.mimetype || "image/jpeg";

    const start = Date.now();
    const result = await runProvider(bytes, contentType);
    const latencyMs = Date.now() - start;

    const normalized = await normalizeItems(result.items, locale);

    return res.json({
      photoId: `upload_${Date.now()}`,
      provider: result.provider,
      confidence: result.confidence,
      items: normalized.map((it) => ({
        label: it.label,
        confidence: it.confidence,
        nutrition: it.nutrition,
        portion: it.portion,
        source: it.source,
      })),
      warnings: result.warnings,
      latencyMs,
    });
  } catch (e: any) {
    return res.status(500).json({ error: e?.message ?? "Analyze upload failed" });
  }
});

const AnalyzeReq = z.object({
  photoId: z.string().min(5),
  mealContext: z
    .object({
      country: z.string().default("PK"),
      locale: z.string().default("en"),
      preferredUnits: z.enum(["metric", "imperial"]).default("metric"),
    })
    .optional(),
});

mealsRouter.post("/analyze", requireAuth, rateLimit, async (req, res) => {
  const parsed = AnalyzeReq.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const userId = req.user.id;
  const { photoId } = parsed.data;

  const { bytes, contentType } = await downloadPhotoBytes({ userId, photoId });

  const start = Date.now();
  const result = await runProvider(bytes, contentType);
  const latencyMs = Date.now() - start;

  const locale = String(parsed.data.mealContext?.locale ?? "en");
  const normalized = await normalizeItems(result.items, locale);

  return res.json({
    photoId,
    provider: result.provider,
    confidence: result.confidence,
    items: normalized.map((it) => ({
      label: it.label,
      confidence: it.confidence,
      nutrition: it.nutrition,
      portion: it.portion,
      source: it.source,
    })),
    warnings: result.warnings,
    latencyMs,
  });
});

mealsRouter.post("/normalize", requireAuth, rateLimit, async (req, res) => {
  const body = req.body ?? {};
  const locale = String(body.locale ?? "en");
  const items = Array.isArray(body.items) ? body.items : [];
  const normalized = await normalizeItems(items, locale);
  return res.json({ items: normalized });
});
