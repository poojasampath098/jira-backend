import OpenAI from "openai";
import { aiConfig } from "../config/env";

export class AiService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: aiConfig.apiKey,
      baseURL: aiConfig.baseURL,
    });
  }

  async generateResponse(prompt: string): Promise<string> {
    console.log("AI SERVICE: generateResponse called");
    try {
      console.log("AI SERVICE: calling chat.completions.create with model:", aiConfig.model);
      const completion = await this.client.chat.completions.create({
        model: aiConfig.model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 500,
      });
      console.log("AI SERVICE: API call succeeded");

      const content = completion.choices?.[0]?.message?.content ?? "No response generated.";
      console.log("AI SERVICE: response length:", content.length);
      return content;
    } catch (error: any) {
      console.log("AI SERVICE: CAUGHT ERROR");
      console.log("  status:", error?.status);
      console.log("  message:", error?.message);
      console.log("  code:", error?.code);
      console.log("  type:", error?.type);
      console.log("  stack:", error?.stack);

      const status = error?.status;
      const message = error?.message || String(error);
      const fullInfo = `status=${status} message=${message}`;

      if (status === 401) {
        throw new Error("AI_AUTH_FAILED: " + fullInfo);
      }
      if (status === 429) {
        throw new Error("AI_QUOTA_EXCEEDED: " + fullInfo);
      }
      throw new Error("AI_ERROR: " + fullInfo);
    }
  }
}
