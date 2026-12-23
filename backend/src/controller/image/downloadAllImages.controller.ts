import { Request, Response } from "express";
import { GroupImage } from "../../models/groupImage.model";
import { canAccessGroup } from "./groupAccess";
import { logger } from "../../utils/logger.util";

function crc32(buffer: Buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createStoredZip(files: Array<{ name: string; data: Buffer }>) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  files.forEach((file) => {
    const name = Buffer.from(file.name);
    const crc = crc32(file.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.data.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    localParts.push(local, name, file.data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.data.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);
    offset += 30 + name.length + file.data.length;
  });
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

export const downloadAllImages = async (req: Request, res: Response) => {
  try {
    const groupId = Array.isArray(req.params.groupId)
      ? req.params.groupId[0]
      : req.params.groupId;
    if (!(await canAccessGroup(req, groupId))) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found or inaccessible" });
    }
    const images = await GroupImage.find({ groupId }).sort({ createdAt: 1 });
    const files = [];
    for (let index = 0; index < images.length; index++) {
      const response = await fetch(images[index].originalUrl);
      if (!response.ok) continue;
      files.push({
        name: `${index + 1}_${images[index].name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
        data: Buffer.from(await response.arrayBuffer()),
      });
    }
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="group-${groupId}-images.zip"`,
    );
    return res.send(createStoredZip(files));
  } catch (error) {
    logger("Download All Images Error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to download images";
    return res.status(500).json({ success: false, message });
  }
};

export const downloadSelectedImages = async (req: Request, res: Response) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    if (!ids.length) {
      return res
        .status(400)
        .json({ success: false, message: "No images selected" });
    }

    const images = await GroupImage.find({ _id: { $in: ids } });
    if (!images.length) {
      return res
        .status(404)
        .json({ success: false, message: "Images not found" });
    }
    const groupId = String(images[0].groupId);
    if (!(await canAccessGroup(req, groupId))) {
      return res
        .status(404)
        .json({ success: false, message: "Images not found or inaccessible" });
    }

    const files = [];
    for (let index = 0; index < images.length; index++) {
      const response = await fetch(images[index].originalUrl);
      if (!response.ok) continue;
      files.push({
        name: `${index + 1}_${images[index].name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
        data: Buffer.from(await response.arrayBuffer()),
      });
    }
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="selected-images.zip"',
    );
    return res.send(createStoredZip(files));
  } catch (error) {
    logger("Download Selected Images Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Unable to download selected images";
    return res.status(500).json({ success: false, message });
  }
};
