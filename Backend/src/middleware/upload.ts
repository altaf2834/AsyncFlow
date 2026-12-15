import multer from "multer";
import path from "path";
import { env } from "../config/env";
import { AppError } from "../utils/errors";

const ALLOWED_EXTENSIONS = new Set([".csv", ".json", ".txt"]);
const ALLOWED_MIME_TYPES = new Set([
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel", // Windows often labels CSV files like this
  "application/json",
  "text/plain",
  "application/octet-stream", // some clients send this for unknown types
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError(400, "Only .csv, .json and .txt files are allowed"));
    }
    cb(null, true);
  },
});

export const uploadSingle = upload.single("file");