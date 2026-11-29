import { createApp } from "./app.js";
import { config } from "./utils/config.js";
import { connectDB, disconnectDB } from "./utils/db.js";
import { User } from "./models/User.js";

async function main() {
  await connectDB();
  await User.init(); // make sure the unique email index exists
  console.log("MongoDB connected");

  const server = createApp().listen(config.port, () =>
    console.log(`API listening on http://localhost:${config.port}/api (${config.env})`),
  );

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
