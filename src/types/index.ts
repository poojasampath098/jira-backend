import { Logger } from 'pino';

export interface SlackUser {
  id: string;
  teamId: string;
  name?: string;
  displayName?: string;
  email?: string;
}

export interface SlackChannel {
  id: string;
  name?: string;
  type?: 'channel' | 'group' | 'im' | 'mpim';
}

export interface SlackMessage {
  userId: string;
  channelId: string;
  teamId: string;
  text: string;
  threadTs?: string;
  messageTs: string;
  botId?: string;
}

export interface AiConfig {
  provider: 'openai' | 'anthropic' | 'gemini' | 'azure' | 'ollama';
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AiCompletionRequest {
  messages: AiMessage[];
  config?: Partial<AiConfig>;
  stream?: boolean;
}

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiCompletionResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model?: string;
}

export interface ConversationMemory {
  id: string;
  userId: string;
  channelId: string;
  threadTs?: string;
  messages: AiMessage[];
  createdAt: Date;
  updatedAt: Date;
  context?: Record<string, unknown>;
}

export type SlackCommandHandler = (args: {
  command: string;
  userId: string;
  channelId: string;
  teamId: string;
  text: string;
  triggerId?: string;
}) => Promise<{ text: string; blocks?: unknown[] } | void>;

export interface AppError {
  code: string;
  message: string;
  statusCode?: number;
  details?: unknown;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: AppError;
  timestamp: string;
}

export interface HealthCheckResult {
  status: 'ok' | 'degraded' | 'error';
  uptime: number;
  timestamp: string;
  services: {
    slack: boolean;
    database: boolean;
    ai: boolean;
  };
}

declare global {
  namespace Express {
    interface Request {
      logger: Logger;
      requestId?: string;
    }
  }
}
