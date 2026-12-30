import rateLimit from "express-rate-limit";

// Basic sanity guard on everything — generous, mostly a DOS backstop since
// tokens/context/compress cost nothing but CPU.
export const generalLimiter = rateLimit({
  windowMs: 60_000,
  limit: Number(process.env.RATE_LIMIT_GENERAL_PER_MIN) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Slow down a little and try again." },
});

// Stricter guard specifically on routes that spend real LLM quota
// (summarize, evaluate, pipeline) — this is what actually protects a
// single free-tier key from being exhausted by one visitor on a public
// demo. Deliberately per-IP, not global, so one heavy user doesn't lock
// everyone else out.
const keylessPipeline = req => req.baseUrl === "/api/pipeline" && req.method === "POST" && req.body?.useLLM === false;
export const llmLimiter = rateLimit({
  skip: keylessPipeline,
  windowMs: 5 * 60_000,
  limit: Number(process.env.RATE_LIMIT_LLM_PER_5MIN) || 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error:
      "You've hit this demo's per-visitor limit for LLM-backed requests. Wait a few minutes before trying again.",
  },
});

// Aggregate quota protects the shared provider from distributed traffic. BYOK still uses per-IP limits.
export const sharedLlmLimiter = rateLimit({windowMs: 60_000, limit: Number(process.env.SHARED_LLM_REQUESTS_PER_MIN)||5, keyGenerator:()=>"shared-provider", skip:req=>keylessPipeline(req)||req.method!=="POST"||(typeof req.body?.apiKey==="string"&&req.body.apiKey.trim().length>0), standardHeaders:true,legacyHeaders:false,message:{error:"Shared API quota exhausted; retry shortly or use your own key."}});
