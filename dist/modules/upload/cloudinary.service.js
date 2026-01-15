"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CloudinaryService = void 0;
require("dotenv/config");
const cloudinary_1 = require("cloudinary");
cloudinary_1.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});
class CloudinaryService {
    async uploadImage(base64) {
        const result = await cloudinary_1.v2.uploader.upload(base64, {
            folder: process.env.CLOUDINARY_UPLOAD_FOLDER || "geomoments",
        });
        return result.secure_url;
    }
}
exports.CloudinaryService = CloudinaryService;
