import "./config/env.config";

import http from "node:http";
import dns from "node:dns";
import express, { Request, Response } from "express";
import cors from "cors";
import mongoose from "mongoose";
import { clerkMiddleware } from "@clerk/express";

import uploadRouter from "./routes/uploadImage.route";
import { apiPerformanceLogger } from "./common/functions/checkAPIPerformance.function";
import authRouter from "./routes/auth.route";
import groupRouter from "./routes/group.route";
import { attachWebsocket } from "./websocket";
import { logger } from "./utils/logger.util";

const app = express();

/* -------------------- Middleware -------------------- */
app.use(
  clerkMiddleware(),
  cors({
    origin: process.env.frontEndConnectionString,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["Content-Length"],
    maxAge: 86400,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(apiPerformanceLogger);

/* -------------------- Routes -------------------- */
app.use("/upload", uploadRouter);
app.use("/auth", authRouter);
app.use("/group", groupRouter);

// //demo route for auth
// app.get("/protected", async (req, res) => {
//   //console.log(getAuth(req));
//   const { userId } = getAuth(req);
//   console.log("Authenticated user ID:", userId);
//   const user = await clerkClient.users.getUser(userId!);

//   //console.log(user);
//   //console.log("Authenticated user ID:", req);
//   if (!userId) {
//     return res.status(401).json({ error: "Unauthorized" });
//   }
//   res.json({ message: "You are authenticated!", userId });
// });

/* -------------------- DB Connection -------------------- */
let isConnected = false;
let connectionPromise: Promise<void> | undefined;

async function configureMongoDns() {
  const mongoUri = process.env.DBConnectionString;
  if (!mongoUri?.startsWith("mongodb+srv://") || process.env.VERCEL === "1")
    return;

  const host = new URL(mongoUri).hostname;
  const srvHost = `_mongodb._tcp.${host}`;

  try {
    await dns.promises.resolveSrv(srvHost);
  } catch (error) {
    logger("MongoDB SRV DNS resolution failed:", error);
    dns.setServers(["1.1.1.1", "1.0.0.1"]);
    try {
      await dns.promises.resolveSrv(srvHost);
    } catch (fallbackError) {
      logger("MongoDB fallback SRV DNS resolution failed:", fallbackError);
      throw fallbackError;
    }
  }
}

const connectDB = async () => {
  if (isConnected) return;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    await configureMongoDns();
    await mongoose.connect(process.env.DBConnectionString as string);
    isConnected = true;

    logger("MongoDB connected");
  })();

  try {
    await connectionPromise;
  } catch (error) {
    connectionPromise = undefined;
    throw error;
  }
};

/* -------------------- Serverless / Vercel Handler -------------------- */
export default async function handler(req: Request, res: Response) {
  await connectDB();
  return app(req, res);
}

/* -------------------- Local / VPS Server -------------------- */
const PORT = Number(process.env.PORT) || 4000;

if (process.env.VERCEL !== "1") {
  connectDB()
    .then(() => {
      const server = http.createServer(app);
      attachWebsocket(server);
      server.listen(PORT, "0.0.0.0", () => {
        logger(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((error) => {
      logger("Failed to start SocialVault:", error);
      process.exitCode = 1;
    });
}
