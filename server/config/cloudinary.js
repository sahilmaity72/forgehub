import { v2 as cloudinary } from "cloudinary";

const requiredVars = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

const missingVars = requiredVars.filter((name) => !process.env[name]);

if (missingVars.length > 0 && process.env.NODE_ENV !== "test") {
  throw new Error(
    `Missing Cloudinary environment variable(s): ${missingVars.join(", ")}`
  );
}

if (missingVars.length === 0) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export default cloudinary;
