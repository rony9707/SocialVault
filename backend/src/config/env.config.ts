// src/config/env.config.ts

import dotenv from "dotenv";
import { Environment } from "../common/enums/environment.enum";
import { logger } from "../utils/logger.util";

const env = (process.env.NODE_ENV as Environment) || Environment.Development;

// Only load dotenv locally (NOT on Vercel)
if (process.env.VERCEL !== "1") {
  dotenv.config({
    path:
      env === Environment.Production ? ".env.production" : ".env.development",
  });
  if (!process.env.DBConnectionString) {
    dotenv.config({ path: ".env" });
  }

  logger("Loaded local env file");
} else {
  logger("Using Vercel environment variables");
}
