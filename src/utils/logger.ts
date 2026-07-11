import pino from 'pino';
import { config } from '../config';

const transport = config.isDev
  ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    }
  : undefined;

export const logger = pino({
  level: config.logLevel,
  transport,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers["x-app-token"]',
      'req.headers["x-oauth-token"]',
      'body.api_key',
      'body.apiKey',
      'body.secret',
      'body.password',
      'body.token',
    ],
    censor: '[REDACTED]',
  },
  serializers: {
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
    err: pino.stdSerializers.err,
  },
});

export function createContextLogger(context: string) {
  return logger.child({ context });
}
