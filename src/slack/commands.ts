import { App } from '@slack/bolt';
import { logger } from '../utils/logger';
import { aiService } from '../ai/ai.service';
import { config } from '../config';
import { prisma } from '../database/client';

export function registerCommandHandlers(app: App): void {
  app.command('/help', async ({ command, ack, respond, client }) => {
    await ack();
    logger.info({ user: command.user_id, channel: command.channel_id }, 'Command: /help');

    await respond({
      text: 'Slack AI Agent - Help',
      blocks: [
        {
          type: 'header',
          text: { type: 'plain_text', text: '🤖 Slack AI Agent - Help', emoji: true },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: 'Here are the available commands and features:',
          },
        },
        {
          type: 'divider',
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '*Slash Commands*\n' +
              '• `/help` - Show this help message\n' +
              '• `/status` - Check system health and status\n' +
              '• `/ask <question>` - Ask the AI a question\n' +
              '• `/summarize [thread_link]` - Summarize a conversation\n' +
              '• `/ticket <title> [description]` - Create a support ticket',
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '*Features*\n' +
              '• *Mention me* in any channel for AI assistance\n' +
              '• *DM me* directly for private conversations\n' +
              '• *Message shortcuts* on any message for quick actions\n' +
              '• *Interactive buttons* in responses\n' +
              '• *Home tab* with quick actions',
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `Running in *${config.nodeEnv}* mode | v1.0.0`,
            },
          ],
        },
      ],
    });
  });

  app.command('/status', async ({ command, ack, respond, client }) => {
    await ack();
    logger.info({ user: command.user_id }, 'Command: /status');

    const startTime = Date.now();
    const services = { slack: false, database: false, ai: false };

    try {
      await client.auth.test();
      services.slack = true;
    } catch {
      services.slack = false;
    }

    try {
      await prisma.$queryRaw`SELECT 1`;
      services.database = true;
    } catch {
      services.database = false;
    }

    services.ai = !!config.ai.openai.apiKey;

    const responseTime = Date.now() - startTime;
    const allOk = Object.values(services).every(Boolean);

    await respond({
      text: allOk ? 'All systems operational' : 'Some services degraded',
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: allOk ? '✅ All Systems Operational' : '⚠️ Service Status',
            emoji: true,
          },
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Slack API:* ${services.slack ? '✅ Connected' : '❌ Disconnected'}`,
            },
            {
              type: 'mrkdwn',
              text: `*Database:* ${services.database ? '✅ Connected' : '❌ Disconnected'}`,
            },
            {
              type: 'mrkdwn',
              text: `*AI Service:* ${services.ai ? '✅ Configured' : '⚠️ Not configured'}`,
            },
            {
              type: 'mrkdwn',
              text: `*Response Time:* ${responseTime}ms`,
            },
          ],
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `Environment: *${config.nodeEnv}* | Uptime: *${Math.floor(process.uptime())}s*`,
            },
          ],
        },
      ],
    });
  });

  app.command('/ask', async ({ command, ack, respond, say, client }) => {
    await ack();
    logger.info({ user: command.user_id, text: command.text }, 'Command: /ask');

    if (!command.text.trim()) {
      await respond({
        text: 'Please provide a question. Usage: `/ask <your question>`',
        response_type: 'ephemeral',
      });
      return;
    }

    try {
      const response = await aiService.chat(
        command.user_id,
        command.channel_id,
        command.text,
      );

      await say({
        text: response,
        thread_ts: command.ts,
      });
    } catch (error) {
      logger.error({ err: error, user: command.user_id }, 'AI error in /ask');
      await respond({
        text: 'Sorry, I encountered an error processing your question. Please try again later.',
        response_type: 'ephemeral',
      });
    }
  });

  app.command('/summarize', async ({ command, ack, respond, client }) => {
    await ack();
    logger.info({ user: command.user_id, text: command.text }, 'Command: /summarize');

    let channelId = command.channel_id;
    let threadTs: string | undefined;

    if (command.text) {
      const threadLinkMatch = command.text.match(/thread_ts=([0-9]+(?:\.[0-9]+)?)/);
      if (threadLinkMatch) {
        threadTs = threadLinkMatch[1];
      }
    }

    try {
      let history;

      if (threadTs) {
        const result = await client.conversations.replies({
          channel: channelId,
          ts: threadTs,
          limit: 100,
        });
        history = result.messages as any[];
      } else {
        const result = await client.conversations.history({
          channel: channelId,
          limit: 50,
        });
        history = result.messages as any[];
      }

      if (!history || history.length === 0) {
        await respond({
          text: 'No messages found to summarize.',
          response_type: 'ephemeral',
        });
        return;
      }

      const messages = history
        .filter((m: any) => !m.bot_id)
        .map((m: any) => ({
          user: m.user || 'unknown',
          text: m.text || '',
          timestamp: new Date(parseFloat(m.ts) * 1000).toLocaleString(),
        }));

      if (messages.length === 0) {
        await respond({
          text: 'No user messages found to summarize.',
          response_type: 'ephemeral',
        });
        return;
      }

      const summaryPrompt = `Please summarize the following conversation. Be concise and highlight key points, decisions, and action items:\n\n${messages.map((m) => `[${m.timestamp}] User ${m.user}: ${m.text}`).join('\n')}`;

      const response = await aiService.chat(
        command.user_id,
        command.channel_id,
        summaryPrompt,
        threadTs,
      );

      await respond({
        text: response,
        response_type: 'ephemeral',
      });
    } catch (error) {
      logger.error({ err: error }, 'Error in /summarize');
      await respond({
        text: 'Sorry, I encountered an error while summarizing. Please try again.',
        response_type: 'ephemeral',
      });
    }
  });

  app.command('/ticket', async ({ command, ack, respond, client }) => {
    await ack();
    logger.info({ user: command.user_id, text: command.text }, 'Command: /ticket');

    const text = command.text.trim();
    if (!text) {
      await respond({
        text: 'Please provide a ticket title. Usage: `/ticket <title> | <description> | <priority>`\nExample: `/ticket Login issue | Users cannot log in after update | high`',
        response_type: 'ephemeral',
      });
      return;
    }

    const parts = text.split('|').map((p) => p.trim());
    const title = parts[0] || 'Untitled Ticket';
    const description = parts[1] || '';
    const priority = ['low', 'medium', 'high', 'critical'].includes(parts[2]?.toLowerCase())
      ? parts[2].toLowerCase()
      : 'medium';

    try {
      const ticket = await prisma.ticket.create({
        data: {
          title,
          description,
          priority,
          status: 'open',
          createdBy: command.user_id,
          channelId: command.channel_id,
        },
      });

      const userInfo = await client.users.info({ user: command.user_id });
      const userName = userInfo.user?.real_name || userInfo.user?.name || 'Unknown';

      await respond({
        text: `Ticket #${ticket.id.slice(0, 8)} created successfully!`,
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: '🎫 New Ticket Created', emoji: true },
          },
          {
            type: 'section',
            fields: [
              { type: 'mrkdwn', text: `*Title:* ${title}` },
              { type: 'mrkdwn', text: `*Priority:* ${priority.toUpperCase()}` },
              { type: 'mrkdwn', text: `*Created by:* ${userName}` },
              { type: 'mrkdwn', text: `*Status:* Open` },
            ],
          },
          {
            type: 'section',
            text: { type: 'mrkdwn', text: `*Description:*\n${description || 'No description provided'}` },
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: { type: 'plain_text', text: '✅ Resolve', emoji: true },
                style: 'primary',
                value: ticket.id,
                action_id: 'ticket_resolve',
              },
              {
                type: 'button',
                text: { type: 'plain_text', text: '📝 Add Note', emoji: true },
                value: ticket.id,
                action_id: 'ticket_add_note',
              },
            ],
          },
        ],
      });
    } catch (error) {
      logger.error({ err: error }, 'Error creating ticket');
      await respond({
        text: 'Sorry, I encountered an error creating the ticket. Please try again.',
        response_type: 'ephemeral',
      });
    }
  });

  logger.info('Command handlers registered');
}
