import { Request, Response } from "express";
import { GroupInvitation } from "../../models/groupInvitation.model";
import { logger } from "../../utils/logger.util";

export const getUserNotifications = async (req: Request, res: Response) => {
  try {
    const { userId } = (req as any).user;

    const notifications = await GroupInvitation.find({
      recipientUserId: userId,
    }).sort({ createdAt: -1 });

    const unreadCount = notifications.filter(
      (notification: any) => !notification.isSeen,
    ).length;

    return res.status(200).json({
      success: true,
      data: notifications.map((notification: any) => ({
        groupId: notification.groupId,
        groupName: notification.groupName,
        status: notification.status,
        isSeen: notification.isSeen,
        invitedAt: notification.createdAt,
      })),
      unreadCount,
    });
  } catch (error) {
    logger("Get Group Notifications Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
