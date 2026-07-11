import { App } from '@slack/bolt';
import { logger } from '../utils/logger';
import { aiService } from '../ai/ai.service';
import { memoryService } from '../ai/memory.service';
import { prisma } from '../database/client';

export function registerEventHandlers(app: App): void {
  app.event('app_mention', async ({ event, say, client, context }) => {
    logger.info({ user: event.user, channel: event.channel }, 'App mentioned');
    const botUserId = context.botUserId || '';

    const text = event.text.replace(`<@${botUserId}>`, '').trim();
    const threadTs = event.thread_ts || event.ts;

    if (!text) {
      await say({
        text: `Hi there! How can I help you? Use \`/help\` to see what I can do.`,
        thread_ts: threadTs,
      });
      return;
    }

    await say({
      text: 'Let me think about that... :thinking_face:',
      thread_ts: threadTs,
    });

    try {
      const userId = event.user as string;
      const channelId = event.channel as string;
      const response = await aiService.chat(
        userId,
        channelId,
        text,
        event.thread_ts,
      );

      await say({
        text: response,
        thread_ts: threadTs,
      });
    } catch (error) {
      logger.error({ err: error, user: event.user }, 'AI response error in app_mention');
      await say({
        text: 'Sorry, I encountered an error processing your request. Please try again later.',
        thread_ts: threadTs,
      });
    }
  });

  app.event('message', async ({ message, say, client, context }) => {
    const msg = message as any;

    if (msg.subtype === 'bot_message' || msg.bot_id) return;
    if (msg.channel_type !== 'im') return;

    logger.info({ user: msg.user, channel: msg.channel }, 'DM received');

    const text = msg.text;
    if (!text) return;

    await say({
      text: 'Let me think about that... :thinking_face:',
      thread_ts: msg.thread_ts || msg.ts,
    });

    try {
      const response = await aiService.chat(
        msg.user,
        msg.channel,
        text,
        msg.thread_ts,
      );

      await say({
        text: response,
        thread_ts: msg.thread_ts || msg.ts,
      });
    } catch (error) {
      logger.error({ err: error, user: msg.user }, 'AI response error in DM');
      await say({
        text: 'Sorry, I encountered an error. Please try again later.',
        thread_ts: msg.thread_ts || msg.ts,
      });
    }
  });

  app.event('member_joined_channel', async ({ event, client }) => {
    const e = event as any;
    logger.info({ user: e.user, channel: e.channel }, 'Member joined channel');

    if (e.user === (await client.auth.test()).user_id) {
      try {
        await client.chat.postMessage({
          channel: e.channel,
          text: `Hello everyone! I'm the AI assistant. Use \`/help\` to see what I can do.`,
        });
      } catch (error) {
        logger.error({ err: error }, 'Failed to send welcome message');
      }
    }
  });

  app.event('app_home_opened', async ({ event, client, context }) => {
    const e = event as any;
    logger.info({ user: e.user, tab: e.tab }, 'Home tab opened');

    try {
      await client.views.publish({
        user_id: e.user,
        view: {
          type: 'home',
          blocks: [
            {
              type: 'header',
              text: { type: 'plain_text', text: 'Welcome to Slack AI Agent :robot_face:', emoji: true },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: 'I am your AI-powered assistant. Here\'s what I can do:\n\n' +
                  '• *Ask questions* - Mention me or send me a DM\n' +
                  '• *Summarize* - Use `/summarize` to summarize threads\n' +
                  '• *Create tickets* - Use `/ticket` to create support tickets\n' +
                  '• *Get help* - Use `/help` to see all commands\n' +
                  '• *Check status* - Use `/status` to check system health',
              },
            },
            {
              type: 'divider',
            },
            {
              type: 'actions',
              elements: [
                {
                  type: 'button',
                  text: { type: 'plain_text', text: ':wave: Say Hello', emoji: true },
                  action_id: 'home_say_hello',
                },
                {
                  type: 'button',
                  text: { type: 'plain_text', text: ':clipboard: Help', emoji: true },
                  action_id: 'home_show_help',
                },
              ],
            },
          ],
        },
      });
    } catch (error) {
      logger.error({ err: error, user: e.user }, 'Failed to publish home tab');
    }
  });

  app.event('app_uninstalled', async () => {
    logger.info('App uninstalled');
  });

  app.event('tokens_revoked', async (event) => {
    logger.info({ event }, 'Tokens revoked');
  });

  logger.info('Event handlers registered');
}
