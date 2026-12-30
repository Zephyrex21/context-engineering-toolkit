import { boundedLegacy } from "../middleware/security.js";
import { Router } from "express";
import { summarizeDocument, compressChatHistory } from "../services/summarizer.js";
import { getAvailableProvider } from "../services/llmClient.js";

export const summarizeRouter = Router();

const MAX_CHARS = 200_000;
const MAX_MESSAGES = 200;

function llmErrorResponse(res, err) {
  if (err.status === 413) return res.status(413).json({ error: err.message });
  if (err.code === "NO_LLM_CONFIGURED") {
    return res.status(503).json({ error: err.message, code: err.code });
  }
  if (err.status === 401 || err.status === 403) return res.status(403).json({error:"Provider rejected the key or model access. Check your selected provider, key and account permissions."});
  if (err.status === 429) {
    return res
      .status(429)
      .json({ error: "Rate limited by the LLM provider's free tier. Wait a moment and try again." });
  }
  console.error("[route] request failed");
  return res.status(502).json({ error: "The LLM provider request failed. Try again shortly." });
}

summarizeRouter.get("/status", (req, res) => {
  const provider = getAvailableProvider();
  res.json({ available: provider !== null, provider });
});

summarizeRouter.post("/document", boundedLegacy(async (req, res) => {
  const { text, budget, chunkTokens, model, provider, apiKey } = req.body ?? {};

  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "`text` is required." });
  }
  if (text.length > MAX_CHARS) {
    return res.status(413).json({ error: `Text exceeds ${MAX_CHARS} character limit for this demo.` });
  }
  if (!Number.isSafeInteger(budget) || budget <= 0 || budget > 16000) {
    return res.status(400).json({ error: "`budget` must be an integer from 1 to 16000." });
  }

  if (chunkTokens !== undefined && (!Number.isSafeInteger(chunkTokens) || chunkTokens < 16 || chunkTokens > 4000)) return res.status(400).json({ error: "chunkTokens must be 16–4000." });
  try {
    const result = await summarizeDocument({
      text,
      budget,
      chunkTokens: chunkTokens || undefined,
      model: model || "gpt-4",
      provider,
      apiKey, // bring-your-own-key: never logged, only forwarded to the provider
    });
    res.json(result);
  } catch (err) {
    llmErrorResponse(res, err);
  }
}));

summarizeRouter.post("/chat", boundedLegacy(async (req, res) => {
  const { messages, keepRecent, targetSummaryTokens, model, provider, apiKey } = req.body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "`messages` must be a non-empty array." });
  }
  if (messages.length > MAX_MESSAGES) {
    return res.status(413).json({ error: `Too many messages — limit is ${MAX_MESSAGES} for this demo.` });
  }
  for (const m of messages) {
    if (!m || typeof m.role !== "string" || typeof m.content !== "string") {
      return res.status(400).json({ error: "Each message needs `role` and `content` strings." });
    }
  }

  if(messages.reduce((sum,m)=>sum+m.role.length+m.content.length,0)>MAX_CHARS)return res.status(413).json({error:"Chat transcript too large."});
  if (keepRecent !== undefined && (!Number.isSafeInteger(keepRecent) || keepRecent < 0 || keepRecent > 200)) return res.status(400).json({ error: "keepRecent must be 0–200." });
  if (targetSummaryTokens !== undefined && (!Number.isSafeInteger(targetSummaryTokens) || targetSummaryTokens < 1 || targetSummaryTokens > 16000)) return res.status(400).json({ error: "targetSummaryTokens must be 1–16000." });
  try {
    const result = await compressChatHistory({
      messages,
      keepRecent: keepRecent ?? undefined,
      targetSummaryTokens: targetSummaryTokens ?? undefined,
      model: model || "gpt-4",
      provider,
      apiKey,
    });
    res.json(result);
  } catch (err) {
    llmErrorResponse(res, err);
  }
}));
