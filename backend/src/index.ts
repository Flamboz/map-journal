import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { init } from "./db/sqlite";
import { buildApp } from "./app";
import { backfillEventPlaces } from "./services/eventPlaceBackfill";
import { backfillPhotoVariants } from "./services/photoVariantBackfill";

function loadEnvFile(relativePath: string) {
  const envPath = path.resolve(process.cwd(), relativePath);
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const PORT = Number(process.env.PORT || 4000);

async function start() {
  await init();
  const app = await buildApp();

  try {
    await app.listen({ port: PORT, host: "127.0.0.1" });
    console.log(`Backend listening on http://localhost:${PORT}`);
    void backfillPhotoVariants(app.log).catch((error: unknown) => app.log.error(error, "Resizing existing photos failed"));
    void backfillEventPlaces(app.log).catch((error: unknown) => app.log.error(error, "Looking up place names failed"));
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

start();
