import { createApp } from "./app";
import { env } from "./config/env";
import { pool } from "./db/pool";

async function main() {
  // Verify DB connectivity on boot
  await pool.query("SELECT 1");

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`Node API listening on http://localhost:${env.PORT}`);
  });
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});

