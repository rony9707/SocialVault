import { Request, Response } from "express";
import { User } from "../../models/user.model";
import { logger } from "../../utils/logger.util";

export const getProfile = async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user;
    const localUser = await User.findOne({ clerkId: userId }).lean();

    if (!localUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      data: {
        clerkId: localUser.clerkId,
        fullName: localUser.name || "SocialVault user",
        imageUrl: localUser.imageUrl || null,
        primaryEmailAddress: { emailAddress: localUser.email },
        createdAt: localUser.createdDate,
        lastLogin: localUser.lastLogin || null,
      },
    });
  } catch (error) {
    logger("Profile Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
