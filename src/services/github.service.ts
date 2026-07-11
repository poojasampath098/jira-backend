import crypto from "crypto";
import axios from "axios";
import { githubConfig, slackConfig } from "../config/env";

export class GitHubService {
  verifySignature(payload: string, signature: string): boolean {
    const expected = crypto
      .createHmac("sha256", githubConfig.webhookSecret)
      .update(payload)
      .digest("hex");

    return `sha256=${expected}` === signature;
  }

  async sendSlackNotification(repo: string, issueKey: string): Promise<void> {
    const text = [
      ":warning: *Build Failed*",
      "",
      "*Repository:*",
      repo,
      "",
      "*Jira Ticket Created:*",
      issueKey,
    ].join("\n");

    await axios.post(slackConfig.webhookUrl, { text });
  }
}
