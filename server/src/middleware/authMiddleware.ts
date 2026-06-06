import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type{ AuthPayload } from "../types/type";
// import { AuthPayload } from "../types/type.ts";
export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  console.log("it is here")
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "No invalid user." });
    return;
  }
  const token = authHeader.split(" ")[1];
  try {
    const decode = jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    ) as AuthPayload;
    req.user = decode;
    console.log(req.user)
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ success: false, message: "Token has expired." });
      return;
    }
    res.status(401).json({ success: false, message: "Invalid token." });
  }
};
