import { config } from './config';
import { app } from './app';
import { receiver, initializeSlack, startSlack } from './slack/slackApp';
import { connectDatabase } from './database/client';
import { logger } from './utils/logger';

async function start(): Promise<void> {
  logger.info(
    { environment: config.nodeEnv, socketMode: config.slack.socketMode },
    'Starting Slack AI Agent backend...',
  );

  await connectDatabase();
  initializeSlack();

  if (!config.slack.socketMode && receiver) {
    app.use(receiver.router);
    logger.info('HTTP mode: Slack receiver mounted on Express');
  }

  const server = app.listen(config.port, () => {
    logger.info({ port: config.port }, `Server running on port ${config.port}`);
  });

  await startSlack();

  const gracefulShutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutdown signal received');
    server.close(async () => {
      try {
        const { slackApp } = await import('./slack/slackApp');
        await slackApp?.stop();
      } catch {
        logger.warn('Slack app stop skipped');
      }
      logger.info('Server shut down gracefully');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled promise rejection');
  });
}

start().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
