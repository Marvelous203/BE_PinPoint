"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const auth_utils_1 = require("./auth.utils");
const authMiddleware = (req) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return { isAuth: false };
    }
    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
        return { isAuth: false };
    }
    const token = parts[1];
    try {
        const decoded = (0, auth_utils_1.verifyAccessToken)(token);
        return { isAuth: true, userId: decoded.userId };
    }
    catch {
        return { isAuth: false };
    }
};
exports.authMiddleware = authMiddleware;
