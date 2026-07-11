import { App } from '@slack/bolt';
import { logger } from '../utils/logger';

export function registerListeners(app: App): void {
  app.error(async (error) => {
    logger.error({ err: error }, 'Slack Bolt global error');
  });
}
