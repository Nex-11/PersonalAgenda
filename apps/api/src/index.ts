import { APP_TIME_ZONE } from "@pa/shared";
import cron from "node-cron";
import { createDb } from "./db/client";
import { runMigrations } from "./db/migrate";
import { loadEnv } from "./env";
import { sendDailyDigest } from "./notify/digest";
import { createFailureAlerter, createMailer } from "./notify/email";
import { buildApp } from "./server";

const env = loadEnv();
const { db, pool } = createDb(env.DATABASE_URL);

await runMigrations(db);

const mailer = createMailer(env, (m) => console.log(m));
const alertFailure = createFailureAlerter(mailer);
const app = await buildApp({ env, db, mailer, alertFailure });

cron.schedule(
  env.DIGEST_CRON,
  () => {
    sendDailyDigest(db, mailer).catch((err) => app.log.error({ err }, "Falha no resumo diário"));
  },
  { timezone: APP_TIME_ZONE },
);

const shutdown = async () => {
  await app.close();
  await pool.end();
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

await app.listen({ port: env.PORT, host: "0.0.0.0" });
