import { App } from '@slack/bolt';
import { logger } from '../utils/logger';
import { aiService } from '../ai/ai.service';
import { prisma } from '../database/client';

export function registerViewHandlers(app: App): void {
  app.view('ask_ai_modal', async ({ ack, body, view, client }) => {
    await ack();
    const b = body as any;
    const question = (view.state.values.question_block.question_input.value || '').trim();

    logger.info({ user: b.user.id, question }, 'Modal submission: ask_ai_modal');

    if (!question) return;

    try {
      await client.chat.postMessage({
        channel: b.user.id,
        text: `:thinking_face: Let me think about: "${question}"`,
      });

      const response = await aiService.chat(b.user.id, b.user.id, question);

      await client.chat.postMessage({
        channel: b.user.id,
        text: response,
      });
    } catch (error) {
      logger.error({ err: error }, 'Error in ask_ai_modal submission');
      await client.chat.postMessage({
        channel: b.user.id,
        text: 'Sorry, I encountered an error. Please try again.',
      });
    }
  });

  app.view('ticket_note_modal', async ({ ack, body, view, client }) => {
    await ack();
    const b = body as any;
    const note = (view.state.values.note_block.note_input.value || '').trim();
    const ticketId = view.private_metadata;

    logger.info({ user: b.user.id, ticketId, note }, 'Modal submission: ticket_note_modal');

    if (!note || !ticketId) return;

    try {
      const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
      if (!ticket) {
        await client.chat.postEphemeral({
          channel: b.user.id,
          user: b.user.id,
          text: 'Ticket not found.',
        });
        return;
      }

      const existingDescription = ticket.description || '';
      const updatedDescription = existingDescription
        ? `${existingDescription}\n\n[Note from <@${b.user.id}>]: ${note}`
        : `[Note from <@${b.user.id}>]: ${note}`;

      await prisma.ticket.update({
        where: { id: ticketId },
        data: { description: updatedDescription },
      });

      await client.chat.postEphemeral({
        channel: b.user.id,
        user: b.user.id,
        text: `Note added to ticket *${ticket.title}* successfully.`,
      });
    } catch (error) {
      logger.error({ err: error, ticketId }, 'Error adding note to ticket');
    }
  });

  app.view('help_modal', async ({ ack }) => {
    await ack();
  });

  logger.info('View handlers registered');
}
