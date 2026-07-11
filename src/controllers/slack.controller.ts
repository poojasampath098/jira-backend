import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export function handleSlackEvents(req: Request, res: Response, next: NextFunction): void {
  const body = req.body;

  logger.debug({ eventType: body.type }, 'Slack event received');

  if (body.type === 'url_verification') {
    res.status(200).json({ challenge: body.challenge });
    return;
  }

  res.status(200).json({ ok: true });
}

export function handleSlackCommands(req: Request, res: Response, next: NextFunction): void {
  logger.debug({ command: req.body.command }, 'Slash command forwarded');
  res.status(200).json({ ok: true });
}

export function handleSlackActions(req: Request, res: Response, next: NextFunction): void {
  const payload = typeof req.body.payload === 'string'
    ? JSON.parse(req.body.payload)
    : req.body.payload;

  logger.debug({ actionId: payload?.actions?.[0]?.action_id }, 'Interactive action forwarded');
  res.status(200).json({ ok: true });
}
