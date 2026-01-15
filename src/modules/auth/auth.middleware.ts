import { Request } from "express";
import { verifyAccessToken } from "./auth.utils";

export interface AuthContext {
  isAuth: boolean;
  userId?: string;
}

export const authMiddleware = (req: Request): AuthContext => {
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
    const decoded = verifyAccessToken(token);
    return { isAuth: true, userId: decoded.userId };
  } catch {
    return { isAuth: false };
  }
};

