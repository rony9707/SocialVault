import { Request, Response } from "express";
import { User } from "../../models/user.model";

export const getProfile = async (req: Request, res: Response) => {
  try {
    const { userId, user } = (req as any).user;
    const localUser = await User.findOne({ clerkId: userId }).lean();
    const primaryEmail =
      user.emailAddresses?.find(
        (email: any) => email.id === user.primaryEmailAddressId,
      ) || user.emailAddresses?.[0];
    const fullName =
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      localUser?.name ||
      "SocialVault user";

    return res.json({
      success: true,
      data: {
        clerkId: userId,
        fullName,
        imageUrl: user.imageUrl || null,
        primaryEmailAddress: primaryEmail
          ? { emailAddress: primaryEmail.emailAddress }
          : null,
        createdAt: user.createdAt,
        lastLogin: localUser?.lastLogin || null,
      },
    });
  } catch (error) {
    console.error("Profile Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
