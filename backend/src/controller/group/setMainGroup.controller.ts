import { Request, Response } from "express";
import { Group } from "../../models/group.model";
import { User } from "../../models/user.model";
import { logger } from "../../utils/logger.util";

export const setMainGroup = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId;
    const clerkUser = (req as any).user?.user;
    const primaryEmail =
      clerkUser?.emailAddresses?.find(
        (item: any) => item.id === clerkUser.primaryEmailAddressId,
      ) || clerkUser?.emailAddresses?.[0];
    const email =
      primaryEmail?.emailAddress ||
      clerkUser?.primaryEmailAddress?.emailAddress ||
      "";

    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found" });
    }

    const isCreator = group.createdBy?.userId === userId;
    const isAdmin = (group as any).admins?.some(
      (admin: any) => admin.userId === userId,
    );
    const hasAccess = group.access.some(
      (accessEmail: string) =>
        accessEmail.toLowerCase() === email.toLowerCase(),
    );
    if (!isCreator && !isAdmin && !hasAccess) {
      return res
        .status(403)
        .json({
          success: false,
          message: "You do not have access to this group",
        });
    }

    await User.findOneAndUpdate(
      { clerkId: userId },
      { mainGroupId: group._id },
    );

    return res.json({
      success: true,
      message: "Main group updated",
      mainGroupId: String(group._id),
    });
  } catch (error) {
    logger("Set Main Group Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
