import { z } from 'zod';

export const healthCheckSchema = z.object({
  includeServices: z.boolean().optional().default(false),
});

export const askQuerySchema = z.object({
  question: z.string().min(1, 'Question is required').max(4000, 'Question too long'),
  channel_id: z.string().optional(),
  thread_ts: z.string().optional(),
});

export const ticketCreateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().max(2000, 'Description too long').optional().default(''),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
});

export const ticketUpdateSchema = z.object({
  id: z.string().uuid('Invalid ticket ID'),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assignedTo: z.string().optional(),
});

export const summarizeSchema = z.object({
  channel_id: z.string().min(1, 'Channel ID is required'),
  thread_ts: z.string().optional(),
  message_count: z.number().int().min(1).max(200).optional().default(50),
});

export const slackEventSchema = z.object({
  type: z.string(),
  event: z.record(z.unknown()),
  team_id: z.string(),
  api_app_id: z.string().optional(),
  token: z.string().optional(),
});

export const slackCommandSchema = z.object({
  command: z.string(),
  text: z.string(),
  user_id: z.string(),
  channel_id: z.string(),
  team_id: z.string(),
  trigger_id: z.string().optional(),
  response_url: z.string().optional(),
});
