import multer from "multer";
import type{ FileFilterCallback } from "multer";
import type{ Request } from "express";

// Allowed file types
const allowedTypes: string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
  "application/pdf",
  "image/svg+xml",
];

// Memory storage (best for Cloudinary)
const storage = multer.memoryStorage();

// File filter with proper TS types
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only images & PDF allowed."));
  }
};

// Multer config
const upload = multer({
  storage,
  limits: {
    fileSize: 7 * 1024 * 1024, // 7MB
  },
  fileFilter,
});

// Reusable exports
export const uploadSingle = (field: string) => upload.single(field);

export const uploadMultiple = (field: string) =>
  upload.array(field, 10); // max 10 files

export default upload;