import { App } from '@slack/bolt';
import { logger } from '../utils/logger';
import { aiService } from '../ai/ai.service';
import { prisma } from '../database/client';

export function registerShortcutHandlers(app: App): void {
  app.shortcut('summarize_message', async ({ shortcut, ack, client, context }) => {
    await ack();
    const s = shortcut as any;
    logger.info({ user: s.user.id, message_ts: s.message_ts }, 'Shortcut: summarize_message');

    try {
      const result = await client.conversations.replies({
        channel: s.channel.id,
        ts: s.message_ts,
        limit: 100,
      });

      const messages = (result.messages as any[]) || [];
      const formattedMessages = messages
        .filter((m: any) => !m.bot_id)
        .map((m: any) => ({
          user: m.user || 'unknown',
          text: m.text || '',
          timestamp: new Date(parseFloat(m.ts) * 1000).toLocaleString(),
        }));

      if (formattedMessages.length === 0) {
        await client.chat.postEphemeral({
          channel: s.channel.id,
          user: s.user.id,
          text: 'No user messages found to summarize.',
        });
        return;
      }

      const summaryPrompt = `Summarize this thread:\n\n${formattedMessages.map((m) => `[${m.timestamp}] ${m.user}: ${m.text}`).join('\n')}`;

      const response = await aiService.chat(
        s.user.id,
        s.channel.id,
        summaryPrompt,
        s.message_ts,
      );

      await client.chat.postEphemeral({
        channel: s.channel.id,
        user: s.user.id,
        text: response,
      });
    } catch (error) {
      logger.error({ err: error }, 'Error in summarize shortcut');
    }
  });

  app.shortcut('ask_ai', async ({ shortcut, ack, client, context }) => {
    await ack();
    const s = shortcut as any;
    logger.info({ user: s.user.id }, 'Shortcut: ask_ai');

    try {
      await client.views.open({
        trigger_id: s.trigger_id,
        view: {
          type: 'modal',
          callback_id: 'ask_ai_modal',
          title: { type: 'plain_text', text: 'Ask AI Assistant', emoji: true },
          submit: { type: 'plain_text', text: 'Ask', emoji: true },
          close: { type: 'plain_text', text: 'Cancel', emoji: true },
          blocks: [
            {
              type: 'input',
              block_id: 'question_block',
              element: {
                type: 'plain_text_input',
                action_id: 'question_input',
                multiline: true,
                placeholder: { type: 'plain_text', text: 'Type your question here...' },
              },
              label: { type: 'plain_text', text: 'Your Question', emoji: true },
            },
          ],
        },
      });
    } catch (error) {
      logger.error({ err: error }, 'Error opening ask_ai modal');
    }
  });

  logger.info('Shortcut handlers registered');
}
