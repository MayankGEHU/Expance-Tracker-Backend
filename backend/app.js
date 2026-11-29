import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./utils/config.js";
import routes from "./routes/index.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/errorHandler.js";

const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

const allowedOrigins = [
  "http://localhost:8080",
  "http://localhost:5173",
  "http://localhost:3000",
  "http://127.0.0.1:8080",
  ...(config.corsOrigins || []),
];

const isAllowedOrigin = (origin) =>
  allowedOrigins.includes(origin) ||
  (config.env !== "production" && LOCALHOST_ORIGIN.test(origin));

export function createApp() {
  const app = express();

  app.disable("x-powered-by");

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || isAllowedOrigin(origin)) {
          return callback(null, true);
        }

        return callback(
          new Error(`CORS: origin ${origin} is not allowed`)
        );
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: true,
      optionsSuccessStatus: 204,
      maxAge: 600,
    })
  );

  app.use(helmet());

  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", apiLimiter, routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}