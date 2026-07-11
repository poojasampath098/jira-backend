import { google, gmail_v1 } from "googleapis";
import { gmailConfig } from "../config/env";

export class GmailService {
  private gmail: gmail_v1.Gmail;

  constructor() {
    const oauth2Client = new google.auth.OAuth2(
      gmailConfig.clientId,
      gmailConfig.clientSecret
    );

    oauth2Client.setCredentials({
      refresh_token: gmailConfig.refreshToken,
    });

    this.gmail = google.gmail({ version: "v1", auth: oauth2Client });
  }

  async sendEmail(to: string, subject: string, body: string): Promise<void> {
    const emailLines = [
      `From: ${gmailConfig.user}`,
      `To: ${to}`,
      "Content-Type: text/plain; charset=utf-8",
      "MIME-Version: 1.0",
      `Subject: ${subject}`,
      "",
      body,
    ];

    const encodedEmail = Buffer.from(emailLines.join("\r\n"))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    await this.gmail.users.messages.send({
      userId: "me",
      requestBody: { raw: encodedEmail },
    });
  }
}
