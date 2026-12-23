import { User } from "../../models/user.model";
import { Request, Response } from "express";
import { logger } from "../../utils/logger.util";

export const authenticate = async (req: Request, res: Response) => {
  try {
    const { userId, user } = (req as any).user;
    const primaryEmail =
      user.emailAddresses?.find(
        (email: any) => email.id === user.primaryEmailAddressId,
      ) || user.emailAddresses?.[0];
    const email = primaryEmail?.emailAddress;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Authenticated user does not have an email address",
      });
    }
    const firstName = user.firstName || "";
    const lastName = user.lastName || "";
    const name = `${firstName} ${lastName}`.trim();
    const imageUrl = user.imageUrl || null;

    let isUserPresent = await User.findOne({ clerkId: userId });

    if (!isUserPresent) {
      isUserPresent = await User.create({
        clerkId: userId,
        email,
        name,
        imageUrl,
        createdDate: new Date(),
        lastLogin: new Date(),
      });
    } else {
      isUserPresent.email = email;
      isUserPresent.name = name || isUserPresent.name;
      isUserPresent.imageUrl = imageUrl;
      isUserPresent.lastLogin = new Date();
      await isUserPresent.save();
    }
    logger("User authenticated successfully:", isUserPresent.email);
    return res.json({
      message: "You are authenticated!",
      authenticated: true,
    });
  } catch (error) {
    logger("Authenticate Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
