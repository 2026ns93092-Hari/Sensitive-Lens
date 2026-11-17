import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/dist/**", "**/evidence/**"],
    environment: "node",
    clearMocks: true,
    restoreMocks: true,
  },
});
