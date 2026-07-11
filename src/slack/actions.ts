import { App } from '@slack/bolt';
import { logger } from '../utils/logger';
import { aiService } from '../ai/ai.service';
import { prisma } from '../database/client';

export function registerActionHandlers(app: App): void {
  app.action('home_say_hello', async ({ ack, client, body }) => {
    await ack();
    const b = body as any;
    logger.info({ user: b.user.id }, 'Action: home_say_hello');

    try {
      await client.chat.postMessage({
        channel: b.user.id,
        text: `Hello <@${b.user.id}>! :wave: How can I help you today?\n\n• Use \`/help\` to see all available commands\n• Or just ask me anything!`,
      });
    } catch (error) {
      logger.error({ err: error }, 'Error handling home_say_hello');
    }
  });

  app.action('home_show_help', async ({ ack, client, body }) => {
    await ack();
    const b = body as any;
    logger.info({ user: b.user.id }, 'Action: home_show_help');

    try {
      await client.chat.postMessage({
        channel: b.user.id,
        text: 'Help is on the way! Use `/help` to see all commands.',
      });
    } catch (error) {
      logger.error({ err: error }, 'Error handling home_show_help');
    }
  });

  app.action('ticket_resolve', async ({ ack, body, client }) => {
    await ack();
    const b = body as any;
    const ticketId = b.actions[0].value;
    logger.info({ user: b.user.id, ticketId }, 'Action: ticket_resolve');

    try {
      const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
      if (!ticket) {
        await client.chat.postEphemeral({
          channel: b.channel?.id || b.user.id,
          user: b.user.id,
          text: 'Ticket not found.',
        });
        return;
      }

      if (ticket.status === 'resolved') {
        await client.chat.postEphemeral({
          channel: b.channel?.id || b.user.id,
          user: b.user.id,
          text: 'This ticket is already resolved.',
        });
        return;
      }

      await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: 'resolved' },
      });

      await client.chat.update({
        channel: b.channel?.id || b.user.id,
        ts: b.message.ts,
        blocks: [
          ...(b.message.blocks || []).map((block: any) => {
            if (block.block_id === 'actions_block' || (block.type === 'actions')) {
              return {
                type: 'context',
                elements: [
                  { type: 'mrkdwn', text: `✅ Resolved by <@${b.user.id}>` },
                ],
              };
            }
            return block;
          }),
        ],
      });
    } catch (error) {
      logger.error({ err: error, ticketId }, 'Error resolving ticket');
    }
  });

  app.action('ticket_add_note', async ({ ack, body, client }) => {
    await ack();
    const b = body as any;
    const ticketId = b.actions[0].value;
    logger.info({ user: b.user.id, ticketId }, 'Action: ticket_add_note');

    try {
      await client.views.open({
        trigger_id: b.trigger_id,
        view: {
          type: 'modal',
          callback_id: 'ticket_note_modal',
          private_metadata: ticketId,
          title: { type: 'plain_text', text: 'Add Note to Ticket', emoji: true },
          submit: { type: 'plain_text', text: 'Add Note', emoji: true },
          close: { type: 'plain_text', text: 'Cancel', emoji: true },
          blocks: [
            {
              type: 'input',
              block_id: 'note_block',
              element: {
                type: 'plain_text_input',
                action_id: 'note_input',
                multiline: true,
                placeholder: { type: 'plain_text', text: 'Enter your note...' },
              },
              label: { type: 'plain_text', text: 'Note', emoji: true },
            },
          ],
        },
      });
    } catch (error) {
      logger.error({ err: error, ticketId }, 'Error opening ticket note modal');
    }
  });

  app.action('feedback_positive', async ({ ack, body, client }) => {
    await ack();
    const b = body as any;
    logger.info({ user: b.user.id }, 'Action: feedback_positive');

    try {
      await client.reactions.add({
        channel: b.channel?.id || b.user.id,
        name: 'heart',
        timestamp: b.message.ts,
      });
    } catch (error) {
      logger.error({ err: error }, 'Error adding reaction');
    }
  });

  app.action('feedback_negative', async ({ ack, body, client }) => {
    await ack();
    const b = body as any;
    logger.info({ user: b.user.id }, 'Action: feedback_negative');

    try {
      await client.chat.postEphemeral({
        channel: b.channel?.id || b.user.id,
        user: b.user.id,
        text: 'Sorry I couldn\'t help! Please let me know how I can improve.',
      });
    } catch (error) {
      logger.error({ err: error }, 'Error sending feedback response');
    }
  });

  app.action('help_get_started', async ({ ack, client, body }) => {
    await ack();
    const b = body as any;

    try {
      await client.views.open({
        trigger_id: b.trigger_id,
        view: {
          type: 'modal',
          callback_id: 'help_modal',
          title: { type: 'plain_text', text: 'Getting Started', emoji: true },
          close: { type: 'plain_text', text: 'Close', emoji: true },
          blocks: [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: '*Welcome to Slack AI Agent!* :tada:\n\n' +
                  'Here\'s how to get started:\n\n' +
                  '1️⃣ *Mention me* in any channel - `@slack-ai-agent what can you do?`\n' +
                  '2️⃣ *DM me* - Send me a direct message\n' +
                  '3️⃣ *Use commands* - `/ask`, `/summarize`, `/ticket`\n' +
                  '4️⃣ *Use shortcuts* - Right-click on any message',
              },
            },
          ],
        },
      });
    } catch (error) {
      logger.error({ err: error }, 'Error opening help modal');
    }
  });

  app.action('summarize_thread', async ({ ack, body, client }) => {
    await ack();
    const b = body as any;
    const threadTs = b.message?.thread_ts || b.message?.ts;
  });

  logger.info('Action handlers registered');
}
