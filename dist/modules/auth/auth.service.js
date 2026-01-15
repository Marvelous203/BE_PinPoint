"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const prismaClient_1 = require("../../prismaClient");
const auth_utils_1 = require("./auth.utils");
class AuthService {
    async register(username, email, password) {
        const existingUser = await prismaClient_1.prisma.user.findFirst({
            where: {
                OR: [{ username }, { email }],
            },
        });
        if (existingUser) {
            throw new Error("Username hoặc email đã tồn tại");
        }
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = await prismaClient_1.prisma.user.create({
            data: {
                username,
                email,
                password: hashedPassword,
            },
        });
        const accessToken = (0, auth_utils_1.generateAccessToken)(user.id);
        const refreshToken = (0, auth_utils_1.generateRefreshToken)(user.id);
        await prismaClient_1.prisma.user.update({
            where: { id: user.id },
            data: { refreshToken },
        });
        return {
            accessToken,
            refreshToken,
            user,
        };
    }
    async login(usernameOrEmail, password) {
        const user = await prismaClient_1.prisma.user.findFirst({
            where: {
                OR: [{ username: usernameOrEmail }, { email: usernameOrEmail }],
            },
        });
        if (!user) {
            throw new Error("Sai thông tin đăng nhập");
        }
        const isValid = await bcrypt_1.default.compare(password, user.password);
        if (!isValid) {
            throw new Error("Sai thông tin đăng nhập");
        }
        const accessToken = (0, auth_utils_1.generateAccessToken)(user.id);
        const refreshToken = (0, auth_utils_1.generateRefreshToken)(user.id);
        await prismaClient_1.prisma.user.update({
            where: { id: user.id },
            data: { refreshToken },
        });
        return {
            accessToken,
            refreshToken,
            user,
        };
    }
    async refreshToken(token) {
        const decoded = (0, auth_utils_1.verifyRefreshToken)(token);
        const user = await prismaClient_1.prisma.user.findUnique({
            where: { id: decoded.userId },
        });
        if (!user || !user.refreshToken || user.refreshToken !== token) {
            throw new Error("Refresh token không hợp lệ");
        }
        const accessToken = (0, auth_utils_1.generateAccessToken)(user.id);
        const newRefreshToken = (0, auth_utils_1.generateRefreshToken)(user.id);
        await prismaClient_1.prisma.user.update({
            where: { id: user.id },
            data: { refreshToken: newRefreshToken },
        });
        return {
            accessToken,
            refreshToken: newRefreshToken,
            user,
        };
    }
}
exports.AuthService = AuthService;
