import "dotenv/config";
import { createApp } from "./app.js";
import { connectMongo } from "./db/mongo.js";
import { warmupEmbeddings } from "./services/embeddings.js";
const app=createApp();
const PORT=process.env.PORT||3001;
const CLIENT_ORIGIN=process.env.CLIENT_ORIGIN||"http://localhost:5173";
// An unknown fatal error may leave the process in an invalid state. Let the host restart it.
process.on("uncaughtException",()=>{console.error("[server] fatal exception");process.exit(1);});
process.on("unhandledRejection",()=>{console.error("[server] unhandled rejection");process.exit(1);});
async function start() {
  await connectMongo(); // no-ops gracefully if MONGO_URI is unset
  warmupEmbeddings(); // intentionally not awaited — loads in background,
  // first /api/context/select call will wait on the same cached promise
  // if it arrives before warmup finishes.
  const server = app.listen(PORT, () => {
    console.log(`[server] listening on :${PORT} (client origin: ${CLIENT_ORIGIN})`);
  });
  server.requestTimeout=60000; server.headersTimeout=15000; server.keepAliveTimeout=5000;
  for (const sig of ["SIGTERM", "SIGINT"]) process.once(sig, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 10000).unref(); });
}

start().catch(()=>{console.error("[server] startup failed");process.exit(1);});
