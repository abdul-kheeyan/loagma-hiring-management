// Starts the API after MongoDB connects.
import { connectDatabase } from "./config/database.js";
import { environment } from "./config/environment.js";
import { createApp } from "./app.js";

async function startServer() {
  await connectDatabase();
  const app = createApp();
  app.listen(environment.port, "127.0.0.1", () => {
    console.log(`Loagma ATS API listening on port ${environment.port}`);
  });
}

startServer().catch((error) => {
  const message = error instanceof Error ? error.message : "Unknown startup error";
  const safeMessage = message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[redacted MongoDB URI]");
  console.error("Failed to start server", safeMessage);
  process.exit(1);
});
