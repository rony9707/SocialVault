// src/utils/logger.ts

import { globalConfig } from "../config/global.config";

export const logger = (...args: unknown[]) => {
  if (globalConfig.debugMode) {
    const err = new Error();

    // Remove this function from stack trace
    Error.captureStackTrace(err, logger);

    const stack = err.stack?.split("\n");

    // Usually the 2nd or 3rd line contains caller info
    const callerLine =
      stack && stack.length > 1 ? stack[1].trim() : "Unknown caller";

    const timestamp = new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    });

    console.log(`[${timestamp}] [LOG FROM]: ${callerLine}`);
    console.log(...args);
  }
};