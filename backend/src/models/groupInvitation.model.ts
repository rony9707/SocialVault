import mongoose from "mongoose";

const groupInvitationSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      index: true,
    },
    groupName: {
      type: String,
      required: true,
    },
    recipientUserId: {
      type: String,
      required: true,
      index: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    invitedByUserId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
      index: true,
    },
    isSeen: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

groupInvitationSchema.index(
  { groupId: 1, recipientUserId: 1, status: 1 },
);

export const GroupInvitation = mongoose.model(
  "GroupInvitation",
  groupInvitationSchema,
);
