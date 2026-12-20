// Scripts run outside Next.js, so load .env.local / .env ourselves (Node 20.12+).
for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {
    /* file missing: fine */
  }
}
