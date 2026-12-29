import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    setupFiles: ["./src/test/setup.js"],
    globals: true,
    maxWorkers: 2,
    testTimeout: 20000, // allow cold tokenizer initialization on constrained CI workers
  },
});
