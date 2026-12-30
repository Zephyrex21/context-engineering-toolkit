import { boundedLegacy } from "../middleware/security.js";
import { Router } from "express";
import { runPipeline } from "../services/pipeline.js";
import { savePipelineRun } from "../db/pipelineRuns.js";

export const pipelineRouter = Router();

const MAX_CHARS = 100_000;

pipelineRouter.post("/run", boundedLegacy(async (req, res) => {
  const { document, query, budget, referenceAnswer, meaningThreshold, model, provider, apiKey, useLLM } = req.body ?? {};

  if (typeof document !== "string" || !document.trim()) {
    return res.status(400).json({ error: "`document` is required." });
  }
  if (typeof query !== "string" || !query.trim()) {
    return res.status(400).json({ error: "`query` is required." });
  }
  if (document.length > MAX_CHARS) {
    return res.status(413).json({ error: `Document exceeds ${MAX_CHARS} character limit for this demo.` });
  }
  if (!Number.isSafeInteger(budget) || budget <= 0 || budget > 16000) {
    return res.status(400).json({ error: "`budget` must be an integer from 1 to 16000." });
  }

  if (useLLM !== undefined && typeof useLLM !== "boolean") return res.status(400).json({error:"useLLM must be boolean."});
  if (useLLM === true && !apiKey) return res.status(400).json({error:"A personal provider key is required for this request."});

  try {
    const result = await runPipeline({
      document,
      query,
      budget,
      referenceAnswer,
      meaningThreshold: meaningThreshold ?? undefined,
      model: model || "gpt-4",
      provider,
      apiKey,
      useLLM,
    });

    // Fire-and-forget: the dashboard is a nice-to-have layered on top of a
    // pipeline run that already succeeded, never a dependency of it.
    savePipelineRun(result, query).catch((err) => {
      console.error("[pipeline] failed to save run for dashboard:", err.name);
    });

    res.json(result);
  } catch (err) {
    console.error("[route] request failed");
    res.status(500).json({ error: "Pipeline run failed." });
  }
}));
