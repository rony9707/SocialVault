import { Request, Response } from "express";
import { Group } from "../../models/group.model";
import { logger } from "../../utils/logger.util";
import runApiPrechecks from "../../common/functions/common.functions";
import { globalConfig } from "../../config/global.config";
import { getPagination, getPaginationMeta } from "../../utils/pagenation.util";
import { GroupInvitation } from "../../models/groupInvitation.model";
import { User } from "../../models/user.model";

export const getGroup = async (req: Request, res: Response) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found" });
    }
    if (!group.createdBy) {
      return res
        .status(500)
        .json({ success: false, message: "Group creator data is missing" });
    }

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
    const admins = (group as any).admins?.length
      ? (group as any).admins
      : [{ userId: group.createdBy.userId, email: group.createdBy.email }];
    const isAdmin =
      group.createdBy.userId === userId ||
      admins.some((admin: any) => admin.userId === userId);
    const isCreator = group.createdBy.userId === userId;

    const hasAccess = group.access.some(
      (accessEmail: string) =>
        accessEmail.toLowerCase() === email.toLowerCase(),
    );
    if (!isCreator && !hasAccess) {
      return res
        .status(403)
        .json({
          success: false,
          message: "You do not have access to this group",
        });
    }

    const invitations = isAdmin
      ? await GroupInvitation.find({ groupId: group._id })
          .select("recipientEmail status")
          .lean()
      : [];

    return res.json({
      success: true,
      data: group,
      isAdmin,
      isCreator,
      admins,
      invitations,
    });
  } catch (error) {
    logger("Get Group Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const getGroups = async (req: Request, res: Response) => {
  try {
    const precheckResult = runApiPrechecks({
      request: req,
      response: res,
      APIKeyCheck: globalConfig.enableGetGroupsAPI,
    });
    if (!precheckResult) return;

    const requestedEmail = req.params.email as string;
    const authenticatedUser = (req as any).user?.user;
    const primaryEmail =
      authenticatedUser?.emailAddresses?.find(
        (item: any) => item.id === authenticatedUser.primaryEmailAddressId,
      ) || authenticatedUser?.emailAddresses?.[0];
    const authenticatedEmail =
      primaryEmail?.emailAddress ||
      authenticatedUser?.primaryEmailAddress?.emailAddress ||
      "";
    const email = requestedEmail === "me" ? authenticatedEmail : requestedEmail;

    if (requestedEmail === "me" && !email) {
      logger("Get Groups Failed: Authenticated user email is required");
      return res.status(400).json({
        success: false,
        message: "Authenticated user email is required",
      });
    }

    const type = (req.query.type as string) || "all"; // created | shared | all

    if (!email) {
      logger("Get Groups Failed: User email is required");
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    // Pagination
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const { skip, perPage, currentPage } = getPagination({ page, limit });

    let filter: any = {};

    // Dynamic filter based on type
    if (type === "created") {
      filter = { "createdBy.email": email };
    } else if (type === "shared") {
      filter = {
        access: email,
        "createdBy.email": { $ne: email }, // exclude own groups
      };
    } else {
      // default: all
      filter = {
        $or: [{ "createdBy.email": email }, { access: email }],
      };
    }

    // Count
    const total = await Group.countDocuments(filter);

    // Fetch
    const groups = await Group.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage);

    const meta = getPaginationMeta({
      total,
      page: currentPage,
      limit: perPage,
    });

    const invitations = await GroupInvitation.find({
      groupId: { $in: groups.map((group) => group._id) },
    })
      .select("groupId recipientEmail status")
      .lean();

    const invitationsByGroup = new Map<string, any[]>();
    invitations.forEach((invitation) => {
      const groupId = String(invitation.groupId);
      invitationsByGroup.set(groupId, [
        ...(invitationsByGroup.get(groupId) || []),
        invitation,
      ]);
    });

    const userId = (req as any).user?.userId;
    const localUser = await User.findOne({ clerkId: userId }).lean();
    const mainGroupId = localUser?.mainGroupId
      ? String(localUser.mainGroupId)
      : "";
    const groupsWithInvitations = groups.map((group) => {
      const isAdmin =
        group.createdBy?.userId === userId ||
        ((group as any).admins || []).some(
          (admin: any) => admin.userId === userId,
        );
      return {
        ...group.toObject(),
        isMain: String(group._id) === mainGroupId,
        isAdmin,
        isCreator: group.createdBy?.userId === userId,
        invitations: isAdmin
          ? invitationsByGroup.get(String(group._id)) || []
          : [],
      };
    });

    logger(`Found ${groups.length} groups for email: ${email}, type: ${type}`);

    return res.json({
      success: true,
      type,
      data: groupsWithInvitations,
      meta,
    });
  } catch (error) {
    logger("Get Groups Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
