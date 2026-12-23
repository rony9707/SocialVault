import { authenticate } from "../controller/user/authenticate.controller";
import { Router } from "express";
import { requireAuth } from "../middleware/authetication.middleware";
import { userSearch } from "../controller/user/usersearch.controller";
import { logout } from "../controller/user/logout.controller";
import { getProfile } from "../controller/user/profile.controller";
import runApiPrechecks from "../common/functions/common.functions";
import { globalConfig } from "../config/global.config";
import { logger } from "../utils/logger.util";
const authRouter = Router();

authRouter.get("/config", (_req, res) => {
  //Run API Prechecks
  const precheckResult = runApiPrechecks({
    request: _req,
    response: res,
    APIKeyCheck: globalConfig.enableLoginAPI,
  });
  if (!precheckResult) return;

  const publishableKey =
    process.env.CLERK_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    logger("CLERK_PUBLISHABLE_KEY is not configured");
    return res.status(500).json({
      success: false,
      message: "CLERK_PUBLISHABLE_KEY is not configured",
    });
  }

  return res.json({ publishableKey });
});

authRouter.get("/login", requireAuth, authenticate); //authenticate user and create user in DB if not present
authRouter.get("/usersearch", requireAuth, userSearch); //search for a user by email
authRouter.get("/profile", requireAuth, getProfile);
authRouter.post("/logout", requireAuth, logout);

export default authRouter;
