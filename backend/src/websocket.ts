import http from "node:http";
import { verifyToken } from "@clerk/backend";
import { Server } from "socket.io";
import { User } from "./models/user.model";
import { logger } from "./utils/logger.util";

let io: Server | undefined;

export function emitToUser(clerkId: string, event: string, payload: unknown) {
  io?.to(`user:${clerkId}`).emit(event, payload);
}

export function attachWebsocket(server: http.Server) {
  const allowedOrigins = (
    process.env.CORS_ORIGINS ||
    process.env.FRONTEND_URL ||
    process.env.frontEndConnectionString ||
    "http://localhost:4200"
  )
    .split(",")
    .map((origin) => origin.trim());

  const websocketServer = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        let isPrivateNetworkOrigin = false;
        try {
          const hostname = new URL(origin || "").hostname;
          isPrivateNetworkOrigin =
            /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname);
        } catch (error) {
          logger("Invalid WebSocket origin:", origin, error);
        }
        callback(
          null,
          !origin ||
            allowedOrigins.includes(origin) ||
            (process.env.NODE_ENV !== "production" && isPrivateNetworkOrigin),
        );
      },
    },
  });
  io = websocketServer;

  const socketsByUser = new Map<string, Set<string>>();

  websocketServer.on("connection", async (socket) => {
    let clerkId: string | undefined;
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token === "string" && token) {
        const payload = await verifyToken(token, {
          secretKey: process.env.CLERK_SECRET_KEY,
        });
        clerkId = payload.sub;
        if (clerkId) {
          socket.join(`user:${clerkId}`);
          const userSockets = socketsByUser.get(clerkId) || new Set<string>();
          userSockets.add(socket.id);
          socketsByUser.set(clerkId, userSockets);
          await User.updateOne(
            { clerkId },
            { $set: { isOnline: true, lastSeen: new Date() } },
          );
        }
      }
    } catch (error) {
      logger("WebSocket authentication Error:", error);
      socket.disconnect(true);
      return;
    }

    socket.on("join_group", (groupId: string) =>
      socket.join(`group:${groupId}`),
    );

    socket.on("leave_group", (groupId: string) =>
      socket.leave(`group:${groupId}`),
    );

    socket.on("disconnect", async () => {
      if (!clerkId) return;
      const userSockets = socketsByUser.get(clerkId) || new Set<string>();
      userSockets.delete(socket.id);
      if (userSockets.size) {
        socketsByUser.set(clerkId, userSockets);
        return;
      }
      socketsByUser.delete(clerkId);
      try {
        await User.updateOne(
          { clerkId },
          { $set: { isOnline: false, lastSeen: new Date() } },
        );
      } catch (error) {
        logger("WebSocket disconnect user update Error:", error);
      }
    });
  });

  return websocketServer;
}
