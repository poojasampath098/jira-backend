import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { generateRequestId } from '../utils';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const requestId = generateRequestId();
  (req as any).requestId = requestId;
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(
      {
        requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        query: req.query,
      },
      `${req.method} ${req.path} ${res.statusCode} ${duration}ms`,
    );
  });

  next();
}
