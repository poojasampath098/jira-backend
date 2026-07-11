import { App, ExpressReceiver, LogLevel } from '@slack/bolt';
import { config } from '../config';
import { logger } from '../utils/logger';
import { registerEventHandlers } from './events';
import { registerCommandHandlers } from './commands';
import { registerShortcutHandlers } from './shortcuts';
import { registerActionHandlers } from './actions';
import { registerViewHandlers } from './views';
import { setupOAuth } from './oauth';

let receiver: ExpressReceiver | undefined;
let slackApp: App | undefined;

const boltLogger = {
  debug: (...msgs: string[]) => logger.debug(msgs.join(' ')),
  info: (...msgs: string[]) => logger.info(msgs.join(' ')),
  warn: (...msgs: string[]) => logger.warn(msgs.join(' ')),
  error: (...msgs: string[]) => logger.error(msgs.join(' ')),
  setLevel: () => {},
  getLevel: () => (config.isDev ? LogLevel.DEBUG : LogLevel.INFO),
  setName: () => {},
};

const hasOAuthConfig = !!(config.slack.clientId && config.slack.clientSecret);

function buildOptions() {
  const base: Record<string, unknown> = {
    logLevel: config.isDev ? LogLevel.DEBUG : LogLevel.INFO,
    logger: boltLogger,
  };

  if (hasOAuthConfig) {
    base.clientId = config.slack.clientId;
    base.clientSecret = config.slack.clientSecret;
    base.stateSecret = config.slack.stateSecret;
    base.scopes = [
      'app_mentions:read',
      'channels:history',
      'channels:join',
      'channels:read',
      'chat:write',
      'chat:write.public',
      'commands',
      'groups:history',
      'groups:read',
      'im:history',
      'im:read',
      'im:write',
      'mpim:history',
      'mpim:read',
      'mpim:write',
      'reactions:read',
      'reactions:write',
      'users:read',
      'users:read.email',
      'team:read',
    ];
    base.installerOptions = {
      directInstall: true,
      stateVerification: false,
    };
  } else {
    base.token = config.slack.botToken;
  }

  return base;
}

export function initializeSlack(): void {
  logger.info('Initializing Slack app...');

  try {
    const opts = buildOptions();

    if (config.slack.socketMode) {
      slackApp = new App({
        ...opts,
        appToken: config.slack.appToken,
        socketMode: true,
      } as any);
      logger.info('Slack App created in Socket Mode');
    } else {
      receiver = new ExpressReceiver({
        signingSecret: config.slack.signingSecret,
        endpoints: {
          events: '/slack/events',
          commands: '/slack/commands',
        },
        processBeforeResponse: true,
      });

      slackApp = new App({
        ...opts,
        receiver,
        appToken: config.slack.appToken,
        socketMode: false,
      } as any);

      logger.info('Slack App created in HTTP Mode');
    }

    registerEventHandlers(slackApp);
    registerCommandHandlers(slackApp);
    registerShortcutHandlers(slackApp);
    registerActionHandlers(slackApp);
    registerViewHandlers(slackApp);
    setupOAuth(slackApp);

    logger.info('Slack handlers registered');
  } catch (error) {
    logger.error({ err: error }, 'Failed to initialize Slack app');
    throw error;
  }
}

export async function startSlack(): Promise<void> {
  if (!slackApp) {
    logger.warn('Slack app not initialized, skipping start');
    return;
  }

  try {
    await slackApp.start();
    logger.info('Slack app started successfully');
  } catch (error: any) {
    if (error?.code === 'slack_webapi_platform_error' && error?.data?.error === 'invalid_auth') {
      logger.warn(
        'Invalid Slack credentials. The REST API server will still run, but Slack features will be unavailable.',
      );
    } else {
      logger.error({ err: error }, 'Failed to start Slack app');
    }
  }
}

export { slackApp, receiver };
