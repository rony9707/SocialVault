import mongoose from "mongoose";

const groupImageSchema = new mongoose.Schema(
  {
    groupId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    fileId: { type: String, required: true },
    name: { type: String, required: true },
    originalUrl: { type: String, required: true },
    thumbnailUrl: { type: String, required: true },
    uploadedBy: { type: String, required: true },
  },
  { timestamps: true },
);

export const GroupImage = mongoose.model("GroupImage", groupImageSchema);
