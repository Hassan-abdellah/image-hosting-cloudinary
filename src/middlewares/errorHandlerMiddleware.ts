import type { Request, Response, NextFunction } from "express";
import multer from "multer";

// Define an interface for Cloudinary's error structure
interface CloudinaryError extends Error {
  http_code?: number | string;
}

export const errorHandler = (
  err: Error | CloudinaryError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
) => {
  // 1. Handle local Multer limits (e.g., file too large)
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ error: "File is too large. Maximum limit is 2MB." });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  // 2. Handle Cloudinary API/Storage specific errors safely
  if ("http_code" in err && err.http_code !== undefined) {
    // Parse to integer safely to avoid Express res.status parameter type errors
    const statusCode =
      typeof err.http_code === "string"
        ? parseInt(err.http_code, 10)
        : err.http_code;

    // Fallback to 400 if parsing somehow fails or returns NaN
    const finalStatus = isNaN(statusCode) ? 400 : statusCode;

    return res.status(finalStatus).json({
      error: "Cloudinary storage engine error",
      details: err.message || "Validation or authentication failure.",
    });
  }

  // 3. Fallback for unhandled server errors
  res
    .status(500)
    .json({ error: "An unexpected internal server error occurred." });
};
