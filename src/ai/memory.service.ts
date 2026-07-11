import { prisma } from '../database/client';
import { AiMessage, ConversationMemory } from '../types';
import { logger } from '../utils/logger';

const MAX_CONTEXT_MESSAGES = 50;
const MAX_CONTEXT_AGE_HOURS = 24;

function parseMessages(raw: unknown): AiMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw as AiMessage[];
}

function parseContext(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  return raw as Record<string, unknown>;
}

export class MemoryService {
  async getOrCreateMemory(
    userId: string,
    channelId: string,
    threadTs?: string,
  ): Promise<ConversationMemory> {
    const conversation = await prisma.conversation.findFirst({
      where: { slackChannelId: channelId },
    });

    if (!conversation) {
      throw new Error(`Conversation not found for channel ${channelId}`);
    }

    const user = await prisma.user.findFirst({
      where: { slackUserId: userId },
    });

    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    let memory = await prisma.conversationMemory.findFirst({
      where: {
        userId: user.id,
        conversationId: conversation.id,
        threadTs: threadTs || null,
      },
    });

    if (!memory) {
      memory = await prisma.conversationMemory.create({
        data: {
          userId: user.id,
          conversationId: conversation.id,
          threadTs: threadTs || null,
          messages: [],
        },
      });
    }

    return {
      id: memory.id,
      userId: memory.userId,
      channelId: conversation.slackChannelId,
      threadTs: memory.threadTs || undefined,
      messages: parseMessages(memory.messages),
      createdAt: memory.createdAt,
      updatedAt: memory.updatedAt,
      context: parseContext(memory.context),
    };
  }

  async addMessage(
    memoryId: string,
    message: AiMessage,
  ): Promise<void> {
    const memory = await prisma.conversationMemory.findUnique({
      where: { id: memoryId },
    });

    if (!memory) {
      logger.warn({ memoryId }, 'Memory not found for adding message');
      return;
    }

    const messages = parseMessages(memory.messages);
    messages.push(message);

    const trimmed = messages.slice(-MAX_CONTEXT_MESSAGES);

    await prisma.conversationMemory.update({
      where: { id: memoryId },
      data: {
        messages: trimmed as any,
        updatedAt: new Date(),
      },
    });
  }

  async clearMemory(memoryId: string): Promise<void> {
    await prisma.conversationMemory.update({
      where: { id: memoryId },
      data: {
        messages: [],
        context: {},
        updatedAt: new Date(),
      },
    });
  }

  async getRecentContext(memoryId: string): Promise<AiMessage[]> {
    const memory = await prisma.conversationMemory.findUnique({
      where: { id: memoryId },
    });

    if (!memory) return [];

    const cutoff = new Date(Date.now() - MAX_CONTEXT_AGE_HOURS * 60 * 60 * 1000);
    if (memory.updatedAt < cutoff) {
      await this.clearMemory(memoryId);
      return [];
    }

    return parseMessages(memory.messages);
  }

  async updateContext(
    memoryId: string,
    context: Record<string, unknown>,
  ): Promise<void> {
    const memory = await prisma.conversationMemory.findUnique({
      where: { id: memoryId },
    });

    if (!memory) return;

    const existingContext = parseContext(memory.context);
    const merged = { ...existingContext, ...context };

    await prisma.conversationMemory.update({
      where: { id: memoryId },
      data: { context: merged as any },
    });
  }
}

export const memoryService = new MemoryService();
