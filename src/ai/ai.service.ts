import axios from 'axios';
import { config } from '../config';
import {
  AiCompletionRequest,
  AiCompletionResponse,
  AiConfig,
  AiMessage,
} from '../types';
import { logger } from '../utils/logger';
import { memoryService } from './memory.service';
import { promptService } from './prompt.service';

type LlmProvider = 'openai' | 'anthropic' | 'gemini' | 'azure' | 'ollama';

interface ProviderConfig {
  baseUrl: string;
  apiKey?: string;
  defaultModel: string;
  headers: Record<string, string>;
}

const PROVIDER_MAP: Record<LlmProvider, ProviderConfig> = {
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    apiKey: config.ai.openai.apiKey,
    defaultModel: 'gpt-4o-mini',
    headers: { Authorization: `Bearer ${config.ai.openai.apiKey || ''}` },
  },
  anthropic: {
    baseUrl: 'https://api.anthropic.com/v1',
    apiKey: config.ai.anthropic.apiKey,
    defaultModel: 'claude-3-sonnet-20241022',
    headers: {
      'x-api-key': config.ai.anthropic.apiKey || '',
      'anthropic-version': '2023-06-01',
    },
  },
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: config.ai.gemini.apiKey,
    defaultModel: 'gemini-2.0-flash',
    headers: {},
  },
  azure: {
    baseUrl: config.ai.azure.endpoint || '',
    apiKey: config.ai.azure.apiKey,
    defaultModel: 'gpt-4o-mini',
    headers: { 'api-key': config.ai.azure.apiKey || '' },
  },
  ollama: {
    baseUrl: config.ai.ollama.baseUrl,
    defaultModel: 'llama3.2',
    headers: {},
  },
};

export class AiService {
  private provider: LlmProvider;
  private model: string;

  constructor(provider: LlmProvider = 'openai') {
    this.provider = provider;
    this.model = PROVIDER_MAP[provider]?.defaultModel || 'gpt-4o-mini';
  }

  setProvider(provider: LlmProvider): void {
    this.provider = provider;
    this.model = PROVIDER_MAP[provider]?.defaultModel || 'gpt-4o-mini';
  }

  setModel(model: string): void {
    this.model = model;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResponse> {
    const provider = PROVIDER_MAP[this.provider];
    if (!provider) {
      throw new Error(`Unsupported LLM provider: ${this.provider}`);
    }

    const mergedConfig: AiConfig = {
      provider: this.provider,
      model: request.config?.model || this.model,
      temperature: request.config?.temperature ?? 0.7,
      maxTokens: request.config?.maxTokens ?? 2048,
    };

    logger.debug(
      { provider: this.provider, model: mergedConfig.model },
      'AI completion request',
    );

    switch (this.provider) {
      case 'openai':
        return this.completeOpenAI(provider, request.messages, mergedConfig);
      case 'anthropic':
        return this.completeAnthropic(provider, request.messages, mergedConfig);
      case 'gemini':
        return this.completeGemini(provider, request.messages, mergedConfig);
      case 'azure':
        return this.completeAzure(provider, request.messages, mergedConfig);
      case 'ollama':
        return this.completeOllama(provider, request.messages, mergedConfig);
      default:
        throw new Error(`Unsupported provider: ${this.provider}`);
    }
  }

  async chat(userId: string, channelId: string, message: string, threadTs?: string): Promise<string> {
    try {
      const memory = await memoryService.getOrCreateMemory(userId, channelId, threadTs);
      const history = await memoryService.getRecentContext(memory.id);

      const messages = promptService.buildConversationContext(message, history);

      const response = await this.complete({ messages });

      await memoryService.addMessage(memory.id, { role: 'user', content: message });
      await memoryService.addMessage(memory.id, { role: 'assistant', content: response.content });

      return response.content;
    } catch (error) {
      logger.error({ err: error }, 'AI chat error');
      throw error;
    }
  }

  private async completeOpenAI(
    provider: ProviderConfig,
    messages: AiMessage[],
    config: AiConfig,
  ): Promise<AiCompletionResponse> {
    const { data } = await axios.post(
      `${provider.baseUrl}/chat/completions`,
      {
        model: config.model,
        messages,
        temperature: config.temperature,
        max_tokens: config.maxTokens,
      },
      { headers: provider.headers },
    );

    return {
      content: data.choices[0].message.content,
      usage: {
        promptTokens: data.usage?.prompt_tokens,
        completionTokens: data.usage?.completion_tokens,
        totalTokens: data.usage?.total_tokens,
      },
      model: data.model,
    };
  }

  private async completeAnthropic(
    provider: ProviderConfig,
    messages: AiMessage[],
    config: AiConfig,
  ): Promise<AiCompletionResponse> {
    const systemMsg = messages.find((m) => m.role === 'system');
    const chatMessages = messages.filter((m) => m.role !== 'system').map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    }));

    const { data } = await axios.post(
      `${provider.baseUrl}/messages`,
      {
        model: config.model,
        messages: chatMessages,
        system: systemMsg?.content,
        max_tokens: config.maxTokens,
        temperature: config.temperature,
      },
      { headers: provider.headers },
    );

    return {
      content: data.content[0].text,
      usage: {
        promptTokens: data.usage?.input_tokens,
        completionTokens: data.usage?.output_tokens,
        totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
      model: data.model,
    };
  }

  private async completeGemini(
    provider: ProviderConfig,
    messages: AiMessage[],
    config: AiConfig,
  ): Promise<AiCompletionResponse> {
    const geminiMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const { data } = await axios.post(
      `${provider.baseUrl}/models/${config.model}:generateContent`,
      {
        contents: geminiMessages,
        generationConfig: {
          temperature: config.temperature,
          maxOutputTokens: config.maxTokens,
        },
      },
      { headers: provider.headers, params: { key: provider.apiKey } },
    );

    return {
      content: data.candidates[0].content.parts[0].text,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount,
        completionTokens: data.usageMetadata?.candidatesTokenCount,
        totalTokens: data.usageMetadata?.totalTokenCount,
      },
      model: config.model,
    };
  }

  private async completeAzure(
    provider: ProviderConfig,
    messages: AiMessage[],
    config: AiConfig,
  ): Promise<AiCompletionResponse> {
    const { data } = await axios.post(
      `${provider.baseUrl}/openai/deployments/${config.model}/chat/completions?api-version=2024-02-15-preview`,
      {
        messages,
        temperature: config.temperature,
        max_tokens: config.maxTokens,
      },
      { headers: provider.headers },
    );

    return {
      content: data.choices[0].message.content,
      usage: {
        promptTokens: data.usage?.prompt_tokens,
        completionTokens: data.usage?.completion_tokens,
        totalTokens: data.usage?.total_tokens,
      },
      model: data.model,
    };
  }

  private async completeOllama(
    provider: ProviderConfig,
    messages: AiMessage[],
    config: AiConfig,
  ): Promise<AiCompletionResponse> {
    const { data } = await axios.post(
      `${provider.baseUrl}/api/chat`,
      {
        model: config.model,
        messages,
        options: {
          temperature: config.temperature,
          num_predict: config.maxTokens,
        },
        stream: false,
      },
    );

    return {
      content: data.message.content,
      usage: {
        promptTokens: data.prompt_eval_count,
        completionTokens: data.eval_count,
        totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
      },
      model: data.model,
    };
  }
}

export const aiService = new AiService();
