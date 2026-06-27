import { defineConfig } from "vitest/config";

// Phase 1 tests exercise Convex functions through convex-test, which requires
// the edge-runtime environment. Pure src/core tests (added from Phase 2) run
// fine here too. When those grow, split into Vitest 4 `projects` so core logic
// runs under the lighter node environment.
export default defineConfig({
  test: {
    environment: "edge-runtime",
    include: ["convex/**/*.test.ts", "src/**/*.test.ts", "test/**/*.test.ts"],
    server: {
      deps: {
        inline: ["convex-test"],
      },
    },
    coverage: {
      provider: "v8",
      include: ["convex/**", "src/core/**", "src/sources/**"],
      exclude: ["convex/_generated/**", "**/*.test.ts", "**/*.d.ts"],
    },
  },
});
