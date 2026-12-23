import { Request, Response } from "express";
import { imagekit } from "../../config/imagekit.config";
import { Group } from "../../models/group.model";
import { GroupImage } from "../../models/groupImage.model";
import { logger } from "../../utils/logger.util";

export const deleteImage = async (req: Request, res: Response) => {
  try {
    const imageId = Array.isArray(req.params.imageId)
      ? req.params.imageId[0]
      : req.params.imageId;
    const image = await GroupImage.findById(imageId);
    if (!image) {
      return res
        .status(404)
        .json({ success: false, message: "Image not found" });
    }

    const group = await Group.findById(image.groupId);
    const userId = (req as any).user?.userId;
    const isAdmin =
      group?.createdBy?.userId === userId ||
      (group as any)?.admins?.some((admin: any) => admin.userId === userId);
    if (!group || !isAdmin) {
      return res
        .status(403)
        .json({
          success: false,
          message: "Only admins and creators can delete images",
        });
    }

    await imagekit.deleteFile(image.fileId);
    await image.deleteOne();
    return res.json({ success: true });
  } catch (error) {
    logger("Delete Image Error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to delete image";
    return res.status(500).json({ success: false, message });
  }
};

export const deleteImages = async (req: Request, res: Response) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    if (!ids.length) {
      return res
        .status(400)
        .json({ success: false, message: "No images selected" });
    }

    const userId = (req as any).user?.userId;
    const images = await GroupImage.find({ _id: { $in: ids } });
    if (!images.length) {
      return res.json({ success: true });
    }

    const groupIds = [...new Set(images.map((image) => String(image.groupId)))];
    for (const groupId of groupIds) {
      const group = await Group.findById(groupId);
      const isAdmin =
        group?.createdBy?.userId === userId ||
        (group as any)?.admins?.some((admin: any) => admin.userId === userId);
      if (!group || !isAdmin) {
        return res
          .status(403)
          .json({
            success: false,
            message: "Only admins and creators can delete images",
          });
      }
    }

    await Promise.all(images.map((image) => imagekit.deleteFile(image.fileId)));
    await GroupImage.deleteMany({ _id: { $in: ids } });
    return res.json({ success: true });
  } catch (error) {
    logger("Delete Images Error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to delete images";
    return res.status(500).json({ success: false, message });
  }
};
