import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{js,jsx}"],
    setupFiles: ["tests/setup.js"],
    env: { VITE_API_BASE_URL: "http://api.test", VITE_CARTO_API_KEY: "" },
    testTimeout: 15000,
  },
});
