import { Request, Response } from "express";
import { GroupImage } from "../../models/groupImage.model";
import { logger } from "../../utils/logger.util";
import { canAccessGroup } from "./groupAccess";

export const getGroupImages = async (req: Request, res: Response) => {
  try {
    const groupId = Array.isArray(req.params.groupId)
      ? req.params.groupId[0]
      : req.params.groupId;
    const group = await canAccessGroup(req, groupId);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found or inaccessible" });
    }

    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.max(
      1,
      parseInt(String(req.query.limit || "1"), 10) || 1,
    );
    const filter = { groupId: group._id };
    const total = await GroupImage.countDocuments(filter);
    const images = await GroupImage.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.json({
      success: true,
      data: images,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger("Get Group Images Error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to load images";
    return res.status(500).json({ success: false, message });
  }
};
