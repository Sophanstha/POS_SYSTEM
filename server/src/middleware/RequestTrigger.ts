import type{ Request, Response, NextFunction } from 'express';

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const start = Date.now();
  const { method, originalUrl } = req;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const status = res.statusCode;

    const color =
      status >= 500 ? '\x1b[31m' :  
      status >= 400 ? '\x1b[33m' :   
      status >= 300 ? '\x1b[36m' :   
      '\x1b[32m';                     

    const reset = '\x1b[0m';
    const timestamp = new Date().toISOString();

    console.log(
      `${timestamp} ${color}${method}${reset} ${originalUrl} ${color}${status}${reset} - ${duration}ms`
    );
  });

  next();
};