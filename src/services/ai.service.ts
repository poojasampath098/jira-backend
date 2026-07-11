import OpenAI from "openai";
import { aiConfig } from "../config/env";

export class AiService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: aiConfig.apiKey });
  }

  async generateResponse(prompt: string): Promise<string> {
    const { choices } = await this.client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
    });

    return choices[0]?.message?.content ?? "No response generated.";
  }
}
