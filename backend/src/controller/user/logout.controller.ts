import { Request, Response } from "express";
import { User } from "../../models/user.model";

export const logout = async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user;

    await User.findOneAndUpdate(
      { clerkId: userId },
      { $set: { isOnline: false, lastSeen: new Date() } },
    );

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};