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

const app = express();

/* -------------------- Middleware -------------------- */
const configuredOrigins = [
  process.env.frontEndConnectionString,
  ...(process.env.CORS_ORIGINS || "").split(","),
]
  .map((origin) => origin?.trim().replace(/\/+$/, ""))
  .filter(Boolean) as string[];

const isLocalOrigin = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  clerkMiddleware(),
  cors({
    origin: (origin, callback) => {
      // Native apps send no Origin header. Browsers must match an allowed origin.
      if (
        !origin ||
        configuredOrigins.includes(origin) ||
        (process.env.NODE_ENV !== "production" && isLocalOrigin(origin))
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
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
  if (!mongoUri?.startsWith("mongodb+srv://") || process.env.VERCEL === "1") return;

  const host = new URL(mongoUri).hostname;
  const srvHost = `_mongodb._tcp.${host}`;

  try {
    await dns.promises.resolveSrv(srvHost);
  } catch {
    dns.setServers(["1.1.1.1", "1.0.0.1"]);
    await dns.promises.resolveSrv(srvHost);
  }
}

const connectDB = async () => {
  if (isConnected) return;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    await configureMongoDns();
    await mongoose.connect(process.env.DBConnectionString as string);
    isConnected = true;

    console.log("MongoDB connected");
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
        console.log(`Server running on http://localhost:${PORT}`);
      });
    })
    .catch((error) => {
      console.error("Failed to start SocialVault:", error);
      process.exitCode = 1;
    });
}
