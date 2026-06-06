import type { NextFunction, Response,Request } from "express";
import type { AuthRequest } from "../types/type.ts";

export const roleGrade = (...allowedRole: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    console.log("it is here also")
    
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated." });
      return;
    }
    if(!allowedRole.includes(req.user.role)){
      res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRole.join(' or ')}.`,
      });
      return;
    }
    next()
  };
};
