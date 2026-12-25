import { defineConfig, devices } from "@playwright/test";

// E2E_PORT lets the suite run when 3100 is taken by another app on this machine.
const PORT = Number(process.env.E2E_PORT || 3100);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  // Dev-server pages compile on first visit, so allow for cold starts.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /(mobile|ui|v2|admin-mobile|cart-sheet)\.spec\.ts/ },
  ],
  webServer: {
    command: `npm run dev -- ${process.env.E2E_WEBPACK === "1" ? "--webpack" : ""} -H 127.0.0.1 -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    // DATABASE_URL is forced empty so the dev server can NEVER pick up a real database from .env.local; tests use a throwaway in-memory one.
    env: { DATABASE_URL: "", DATABASE_URL_UNPOOLED: "", RATE_LIMIT_MULTIPLIER: "100", NEXT_PUBLIC_DEMO_MODE: "1", FIXIT_PGLITE_DIR: "memory://", NEXT_PUBLIC_WHATSAPP_NUMBER: "920000000000", ADMIN_SETUP_TOKEN: "e2e-setup-token-0123456789", TWO_FACTOR_KEY: "e2e-two-factor-key-0123456789-abcdefghij",
      JAZZCASH_MERCHANT_ID: "MC-E2E", JAZZCASH_PASSWORD: "e2e-password", JAZZCASH_INTEGRITY_SALT: "e2e-integrity-salt-123456",
      CLOUDINARY_CLOUD_NAME: "e2e-cloud", CLOUDINARY_API_KEY: "123456789", CLOUDINARY_API_SECRET: "e2e-cloudinary-secret" },
  },
});
