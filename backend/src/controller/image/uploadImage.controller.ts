import { Request, Response } from "express";
import multer from "multer";
import { imagekit } from "../../config/imagekit.config";
import { GroupImage } from "../../models/groupImage.model";
import { authenticatedEmail, canAccessGroup } from "./groupAccess";
import runApiPrechecks from "../../common/functions/common.functions";
import { globalConfig } from "../../config/global.config";
import { logger } from "../../utils/logger.util";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    callback(null, file.mimetype.startsWith("image/"));
  },
});

export const uploadImage = [
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      //Run API Prechecks
      const precheckResult = runApiPrechecks({
        request: req,
        response: res,
        APIKeyCheck: globalConfig.enableImageUploadAPI,
      });
      if (!precheckResult) return;

      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, message: "One image is required" });
      }

      const groupId = req.body.groupId;
      const group = await canAccessGroup(req, groupId);
      if (!group) {
        return res
          .status(404)
          .json({ success: false, message: "Group not found or inaccessible" });
      }

      const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
      const uploaded = await imagekit.upload({
        file: req.file.buffer,
        fileName: `${Date.now()}_${safeName}`,
        folder: `SocialVault/groups/${groupId}`,
      });
      const thumbnailUrl = imagekit.url({
        src: uploaded.url,
        transformation: [{ width: "1200", height: "1200", crop: "at_max" }],
      });

      const image = await GroupImage.create({
        groupId,
        fileId: uploaded.fileId,
        name: req.file.originalname,
        originalUrl: uploaded.url,
        thumbnailUrl,
        uploadedBy: authenticatedEmail(req),
      });

      return res.status(201).json({ success: true, data: image });
    } catch (error) {
      logger("Upload Image Error:", error);
      const message = error instanceof Error ? error.message : "Upload failed";
      return res.status(500).json({ success: false, message, error: message });
    }
  },
];
