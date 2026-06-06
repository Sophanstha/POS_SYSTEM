import  type{ Request, Response, NextFunction } from 'express';


export const outletGuard = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Not authenticated.' });
    return;
  }

  if (req?.user.role === 'superadmin') {
    // superadmin can filter by outlet via query param or see all
    req.outlet_id = req.query.outlet_id
      ? Number(req.query.outlet_id)
      : null;
  } else {
    // admin and cashier are locked to their outlet
    if (!req.user.outlet_id) {
      res.status(403).json({
        success: false,
        message: 'Your account is not assigned to any outlet.',
      });
      return;
    }
    req.outlet_id = req.user.outlet_id;
  }

  next();
};