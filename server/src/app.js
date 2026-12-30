import express from "express";
import {createTelemetry} from "./middleware/telemetry.js";
import { v2Router } from "./v2/router.js";
import cors from "cors";
import { healthRouter } from "./routes/health.js";
import { tokensRouter } from "./routes/tokens.js";
import { contextRouter } from "./routes/context.js";
import { compressRouter } from "./routes/compress.js";
import { summarizeRouter } from "./routes/summarize.js";
import { evaluateRouter } from "./routes/evaluate.js";
import { pipelineRouter } from "./routes/pipeline.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { generalLimiter, llmLimiter, sharedLlmLimiter } from "./middleware/rateLimit.js";

import { validateRequest } from "./middleware/security.js";

export function createApp({clientOrigin=process.env.CLIENT_ORIGIN||"http://localhost:5173"}={}) {
const app=express();
const telemetry=createTelemetry();app.locals.telemetry=telemetry;app.use(telemetry.middleware);
const allowedOrigins=clientOrigin.split(",").map(s=>s.trim()).filter(Boolean);
app.disable("x-powered-by");
// Trust a single known reverse proxy only on Render or when explicitly configured.
if (process.env.RENDER === "true" || process.env.TRUST_PROXY_HOPS === "1") app.set("trust proxy", 1);
app.use((req,res,next)=>{res.set({"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'","Cache-Control":"no-store"});next();});
app.use((req,res,next)=>{const origin=req.get("Origin");if(origin&&!allowedOrigins.includes(origin))return res.status(403).json({error:"Origin not allowed."});next();});
app.use(cors({ origin: allowedOrigins, exposedHeaders:["X-Request-ID","Retry-After"] }));
app.use(express.json({ limit: "1mb", strict: true }));
app.use("/api", generalLimiter, validateRequest);

app.use("/api/health", healthRouter);
app.use("/api/v2", v2Router);
app.use("/api/tokens", tokensRouter);
app.use("/api/context", contextRouter);
app.use("/api/compress", compressRouter);
app.use("/api/summarize", llmLimiter, sharedLlmLimiter, summarizeRouter);
app.use("/api/evaluate", llmLimiter, sharedLlmLimiter, evaluateRouter);
app.use("/api/pipeline", llmLimiter, sharedLlmLimiter, pipelineRouter);
app.use("/api/dashboard", dashboardRouter);

// 404
app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

// Central error handler — never leak a raw stack trace to a public demo
app.use((err, req, res, next) => {
  console.error("[request] failed", Number(err.status)||500);
  const status = err.status === 413 ? 413 : err.status === 400 ? 400 : 500;
  res.status(status).json({ error: status === 413 ? "Request too large." : status === 400 ? "Invalid JSON." : "Internal server error." });
});

return app;
}
