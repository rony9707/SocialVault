import { uploadImage } from "../controller/image/uploadImage.controller";
import { getGroupImages } from "../controller/image/getGroupImages.controller";
import { downloadOriginalImage } from "../controller/image/downloadImage.controller";
import { downloadAllImages, downloadSelectedImages } from "../controller/image/downloadAllImages.controller";
import { deleteImage, deleteImages } from "../controller/image/deleteImage.controller";
import { Router } from "express";
import { requireAuth } from "../middleware/authetication.middleware";
const uploadRouter = Router();

uploadRouter.post("/uploadImage", requireAuth, uploadImage); //Upload Image Route
uploadRouter.get("/group/:groupId", requireAuth, getGroupImages);
uploadRouter.get("/download-all/:groupId", requireAuth, downloadAllImages);
uploadRouter.post("/download-selected", requireAuth, downloadSelectedImages);
uploadRouter.get("/download/:imageId", requireAuth, downloadOriginalImage);
uploadRouter.delete("/selected", requireAuth, deleteImages);
uploadRouter.delete("/:imageId", requireAuth, deleteImage);

export default uploadRouter;
