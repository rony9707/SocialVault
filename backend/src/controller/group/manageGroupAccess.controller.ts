import { logger } from "../../utils/logger.util";
import { Group } from "../../models/group.model";
import { Request, Response } from "express";
import runApiPrechecks from "../../common/functions/common.functions";
import { globalConfig } from "../../config/global.config";
import { User } from "../../models/user.model";
import { emitToUser } from "../../websocket";
import { GroupInvitation } from "../../models/groupInvitation.model";

export const modifyGroup = async (req: Request, res: Response) => {
  try {
    // Run API Prechecks
    const precheckResult = runApiPrechecks({
      request: req,
      response: res,
      APIKeyCheck: globalConfig.enableModifyGroupAPI,
    });
    if (!precheckResult) return;

    const { userId } = (req as any).user;

    const groupId = req.params.groupId as string;
    const email = req.params.email as string;
    const action = req.params.action as string; // add | remove

    //Run API Data Checks
    if (!(await checkAPIData(res, groupId, email, action))) {
      return;
    }

    // Find group
    const group = await Group.findById(groupId);

    if (!group) {
      logger("Modify Group Failed: Group not found");
      return res
        .status(404)
        .json({ success: false, message: "Group not found" });
    }
    if (!group.createdBy) {
      return res
        .status(500)
        .json({ success: false, message: "Group creator data is missing" });
    }

    const admins = (group as any).admins?.length
      ? (group as any).admins
      : [{ userId: group.createdBy.userId, email: group.createdBy.email }];
    const isAdmin =
      group.createdBy.userId === userId ||
      admins.some((admin: any) => admin.userId === userId);

    const clerkUser = (req as any).user?.user;
    const primaryEmail =
      clerkUser?.emailAddresses?.find(
        (item: any) => item.id === clerkUser.primaryEmailAddressId,
      ) || clerkUser?.emailAddresses?.[0];
    const authenticatedEmail =
      primaryEmail?.emailAddress ||
      clerkUser?.primaryEmailAddress?.emailAddress ||
      "";
    const isLeavingOwnMembership =
      action === "remove" &&
      authenticatedEmail.toLowerCase() === email.toLowerCase();

    if (!isAdmin && !isLeavingOwnMembership) {
      logger("Modify Group Failed: Unauthorized");
      return res.status(403).json({
        success: false,
        message: "You are not authorized to modify this group",
      });
    }

    if (
      ["makeadmin", "removeadmin"].includes(action) &&
      group.createdBy.userId !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: "Only the creator can change administrators",
      });
    }

    // Prevent removing creator
    if (action === "remove" && email === group?.createdBy?.email) {
      logger("Modify Group Failed: Cannot remove creator");
      return res.status(400).json({
        success: false,
        message: "Creator cannot be removed from the group",
      });
    }

    let message = "";

    if (action === "makeadmin" || action === "removeadmin") {
      if (email === group.createdBy.email) {
        return res.status(400).json({
          success: false,
          message: "The creator cannot lose creator status",
        });
      }

      const targetUser = await User.findOne({ email });
      if (!targetUser) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }
      if (action === "makeadmin") {
        if (!group.access.includes(email)) {
          return res.status(400).json({
            success: false,
            message: "User must have access before becoming an admin",
          });
        }
        const alreadyAdmin = admins.some(
          (admin: any) => admin.userId === targetUser.clerkId,
        );
        if (!alreadyAdmin) {
          (group as any).admins.push({
            userId: targetUser.clerkId,
            email,
          });
        }
        message = "Admin added";
      } else {
        (group as any).admins = admins.filter(
          (admin: any) => admin.userId !== targetUser.clerkId,
        );
        message = "Admin removed";
      }
    }

    if (action === "add") {
      // prevent duplicate invite
      const alreadyInvited = await GroupInvitation.findOne({
        recipientEmail: email.toLowerCase(),
        groupId: group._id,
        status: "pending",
      });

      if (alreadyInvited) {
        return res.status(400).json({
          success: false,
          message: "User already invited",
        });
      }

      // prevent already accepted users
      if (group.access.includes(email)) {
        return res.status(400).json({
          success: false,
          message: "User already has access",
        });
      }

      const invitedUser = await User.findOne({ email: email.toLowerCase() });
      if (!invitedUser) {
        return res
          .status(404)
          .json({ success: false, message: "User not found" });
      }
      await GroupInvitation.create({
        groupId: group._id,
        groupName: group.name,
        recipientUserId: invitedUser.clerkId,
        recipientEmail: email,
        invitedByUserId: userId,
      });

      if (invitedUser?.clerkId) {
        emitToUser(invitedUser.clerkId, "group_invite", {
          groupId: group._id,
          groupName: group.name,
        });
      }

      message = "Invite sent";
    }

    if (action === "remove") {
      // remove from access
      group.access = group.access.filter((e: string) => e !== email);

      // remove notification
      const removedUser = await User.findOne({ email: email.toLowerCase() });
      await GroupInvitation.deleteMany({
        groupId: group._id,
        recipientEmail: email.toLowerCase(),
      });

      if (removedUser?.clerkId && !isLeavingOwnMembership) {
        emitToUser(removedUser.clerkId, "group_removed", {
          groupId: group._id,
          groupName: group.name,
        });
      }

      message = "User removed completely";
    }
    await group.save();

    return res.status(200).json({
      success: true,
      message,
    });
  } catch (error: any) {
    logger("Modify Group Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

async function checkAPIData(
  res: Response,
  groupId: string,
  email: string,
  action: string,
): Promise<boolean> {
  if (!groupId) {
    logger("Modify Group Failed: groupId is required");
    res.status(400).json({ success: false, message: "Group ID is required" });
    return false;
  }

  // Check if email exists in User collection
  const userExists = await User.findOne({ email });

  if (!userExists) {
    logger("Modify Group Failed: Email not found in User collection");
    res.status(400).json({
      success: false,
      message: "User with this email does not exist",
    });
    return false;
  }

  if (!email) {
    logger("Modify Group Failed: email is required");
    res.status(400).json({ success: false, message: "Email is required" });
    return false;
  }

  if (!["add", "remove", "makeadmin", "removeadmin"].includes(action)) {
    logger("Modify Group Failed: Invalid action");
    res.status(400).json({
      success: false,
      message: "Invalid group action",
    });
    return false;
  }
  return true;
}
