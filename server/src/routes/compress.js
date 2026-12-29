import { boundedLegacy } from "../middleware/security.js";
import { Router } from "express";
import { compressText } from "../services/compressor.js";

export const compressRouter = Router();

const MAX_CHARS = 200_000;

compressRouter.post("/", boundedLegacy(async (req, res) => {
  const { text, budget, query, model, dedupeThreshold } = req.body ?? {};

  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "`text` is required." });
  }
  if (text.length > MAX_CHARS) {
    return res.status(413).json({ error: `Text exceeds ${MAX_CHARS} character limit for this demo.` });
  }
  if (!Number.isSafeInteger(budget) || budget <= 0 || budget > 16000) {
    return res.status(400).json({ error: "`budget` must be an integer from 1 to 16000." });
  }
  if (query !== undefined && typeof query !== "string") {
    return res.status(400).json({ error: "`query`, if provided, must be a string." });
  }

  try {
    const result = await compressText({
      text,
      budget,
      query: query && query.trim() ? query.trim() : undefined,
      model: model || "gpt-4",
      dedupeThreshold: dedupeThreshold ?? undefined,
    });
    res.json(result);
  } catch (err) {
    console.error("[route] request failed");
    res.status(500).json({ error: "Failed to compress text." });
  }
}));
