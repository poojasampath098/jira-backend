import { App } from '@slack/bolt';
import { logger } from '../utils/logger';
import { prisma } from '../database/client';

export function setupOAuth(app: App): void {
  logger.info('OAuth handlers registered (configure client/secret for full OAuth support)');

  app.event('tokens_revoked', async (event) => {
    const e = event as any;
    logger.info({ tokens: e.tokens }, 'OAuth tokens revoked');

    if (e.tokens?.oauth?.length) {
      for (const token of e.tokens.oauth) {
        try {
          const installation = await prisma.slackInstallation.findFirst({
            where: { userToken: token },
          });

          if (installation) {
            await prisma.slackInstallation.delete({
              where: { id: installation.id },
            });
            logger.info({ teamId: installation.teamId }, 'Installation removed after token revocation');
          }
        } catch (error) {
          logger.error({ err: error, token }, 'Error handling token revocation');
        }
      }
    }
  });

  app.event('app_uninstalled', async () => {
    logger.info('OAuth: App uninstalled');
  });

  logger.info('OAuth handlers registered');
}
