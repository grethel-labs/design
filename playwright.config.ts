import { defineConfig, devices } from "@playwright/test";

const browser = { testDir: "test/browser" };

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:8771", trace: "off" },
  webServer: {
    command: "npx vite preview",
    url: "http://localhost:8771",
    reuseExistingServer: false,
  },
  projects: [
    { name: "unit", testDir: "test/unit" },
    { name: "chromium", ...browser, use: devices["Desktop Chrome"] },
    { name: "firefox", ...browser, use: devices["Desktop Firefox"] },
    { name: "webkit", ...browser, use: devices["Desktop Safari"] },
  ],
});
