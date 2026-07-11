import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  SLACK_SIGNING_SECRET: z.string().min(1),
  SLACK_BOT_TOKEN: z.string().min(1),
  SLACK_APP_TOKEN: z.string().min(1),
  SLACK_CLIENT_ID: z.string().optional(),
  SLACK_CLIENT_SECRET: z.string().optional(),
  SLACK_STATE_SECRET: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  AZURE_OPENAI_ENDPOINT: z.string().optional(),
  AZURE_OPENAI_KEY: z.string().optional(),
  OLLAMA_BASE_URL: z.string().optional(),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  SLACK_SOCKET_MODE: z.coerce.boolean().default(true),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = {
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV,
  isDev: parsed.data.NODE_ENV === 'development',
  isProd: parsed.data.NODE_ENV === 'production',
  slack: {
    signingSecret: parsed.data.SLACK_SIGNING_SECRET,
    botToken: parsed.data.SLACK_BOT_TOKEN,
    appToken: parsed.data.SLACK_APP_TOKEN,
    clientId: parsed.data.SLACK_CLIENT_ID,
    clientSecret: parsed.data.SLACK_CLIENT_SECRET,
    stateSecret: parsed.data.SLACK_STATE_SECRET,
    socketMode: parsed.data.SLACK_SOCKET_MODE,
  },
  database: {
    url: parsed.data.DATABASE_URL,
  },
  jwt: {
    secret: parsed.data.JWT_SECRET || 'fallback-secret-do-not-use-in-production',
  },
  ai: {
    openai: {
      apiKey: parsed.data.OPENAI_API_KEY,
    },
    anthropic: {
      apiKey: parsed.data.ANTHROPIC_API_KEY,
    },
    gemini: {
      apiKey: parsed.data.GEMINI_API_KEY,
    },
    azure: {
      endpoint: parsed.data.AZURE_OPENAI_ENDPOINT,
      apiKey: parsed.data.AZURE_OPENAI_KEY,
    },
    ollama: {
      baseUrl: parsed.data.OLLAMA_BASE_URL || 'http://localhost:11434',
    },
  },
  logLevel: parsed.data.LOG_LEVEL,
} as const;

export type Config = typeof config;
