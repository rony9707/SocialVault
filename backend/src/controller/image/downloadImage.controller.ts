import { Request, Response } from "express";
import { GroupImage } from "../../models/groupImage.model";
import { canAccessGroup } from "./groupAccess";
import { logger } from "../../utils/logger.util";

export const downloadOriginalImage = async (req: Request, res: Response) => {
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
    if (!(await canAccessGroup(req, String(image.groupId)))) {
      return res
        .status(404)
        .json({ success: false, message: "Image not found or inaccessible" });
    }

    const response = await fetch(image.originalUrl);
    if (!response.ok || !response.body) {
      return res
        .status(502)
        .json({ success: false, message: "Unable to fetch original image" });
    }

    res.setHeader(
      "Content-Type",
      response.headers.get("content-type") || "application/octet-stream",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${image.name.replace(/["\\]/g, "_")}"`,
    );
    return res.send(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    logger("Download Image Error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to download image";
    return res.status(500).json({ success: false, message });
  }
};
