import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import { receiver } from './slack/slackApp';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';
import routes from './routes';
import { logger } from './utils/logger';

const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: config.isDev ? '*' : process.env.CORS_ORIGIN,
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(requestLogger);

app.use('/api', apiLimiter, routes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/', (_req, res) => {
  res.json({
    name: 'Slack AI Agent Backend',
    version: '1.0.0',
    status: 'running',
    environment: config.nodeEnv,
  });
});

app.use(errorHandler);

export { app };
