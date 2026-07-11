import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/client';
import { config } from '../config';
import { logger } from '../utils/logger';
import { HealthCheckResult } from '../types';

export async function getHealth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const start = Date.now();
    const result: HealthCheckResult = {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      services: {
        slack: false,
        database: false,
        ai: false,
      },
    };

    const includeServices = req.query.services === 'true';

    if (includeServices) {
      result.services.slack = true;
      try {
        await prisma.$queryRaw`SELECT 1`;
        result.services.database = true;
      } catch {
        result.services.database = false;
        result.status = 'degraded';
      }

      result.services.ai = !!config.ai.openai.apiKey;

      if (!result.services.database || !result.services.ai) {
        result.status = 'degraded';
      }
    }

    const responseTime = Date.now() - start;

    res.status(result.status === 'ok' ? 200 : 503).json({
      ...result,
      responseTime: `${responseTime}ms`,
      environment: config.nodeEnv,
      version: '1.0.0',
    });
  } catch (error) {
    next(error);
  }
}

export async function getLiveness(req: Request, res: Response): Promise<void> {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
  });
}
