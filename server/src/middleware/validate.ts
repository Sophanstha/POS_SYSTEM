import { type ZodTypeAny } from 'zod';
import type { Request, Response, NextFunction } from 'express';

export const validate = (schema: ZodTypeAny) => (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    res.status(422).json({
      success: false,
      message: 'Validation failed.',
      errors: result.error.issues.map((e) => ({  // ✅ .issues not .errors
        field: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  req.body = result.data;
  next();
};