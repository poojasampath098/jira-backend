import { App } from "@slack/bolt";
import { slackBoltConfig } from "./config/env";
import { JiraService, GmailService, CalendarService, AiService } from "./services";
import { jiraConfig } from "./config/env";

export async function startSlackBolt() {
  const app = new App({
    token: slackBoltConfig.botToken,
    socketMode: true,
    appToken: slackBoltConfig.appToken,
  });

  app.command("/jira", async ({ command, ack, respond }) => {
    await ack();
    const text = (command.text ?? "").trim();
    const lower = text.toLowerCase();

    try {
      if (lower.startsWith("create")) {
        const title = text.slice("create".length).trim();
        if (!title) {
          await respond({ response_type: "ephemeral", text: "Please provide a title after `create`. Example: `/jira create Login Bug`" });
          return;
        }
        const jira = new JiraService();
        const issue = await jira.createIssue({
          fields: { project: { key: jiraConfig.projectKey }, summary: title, issuetype: { name: "Task" } },
        });
        await respond({ response_type: "in_channel", text: `✅ Jira Issue Created: ${issue.key}` });
        return;
      }

      if (lower.startsWith("email")) {
        const rest = text.slice("email".length).trim();
        const spaceIndex = rest.indexOf(" ");
        if (spaceIndex === -1) {
          await respond({ response_type: "ephemeral", text: "Please provide a receiver email and message. Example: `/jira email recipient@example.com Your message here`" });
          return;
        }
        const receiverEmail = rest.slice(0, spaceIndex).trim();
        const message = rest.slice(spaceIndex + 1).trim();
        if (!receiverEmail || !receiverEmail.includes("@")) {
          await respond({ response_type: "ephemeral", text: "Please provide a valid receiver email address." });
          return;
        }
        if (!message) {
          await respond({ response_type: "ephemeral", text: "Please provide a message after the email address." });
          return;
        }
        const gmail = new GmailService();
        await gmail.sendEmail(receiverEmail, "Jira Slack Notification", message);
        await respond({ response_type: "in_channel", text: `✅ Email sent to ${receiverEmail}` });
        return;
      }

      await respond({ response_type: "ephemeral", text: "Usage: `/jira create <issue title>` or `/jira email <receiver_email> <message>`" });
    } catch (error) {
      console.error("Slack Bolt /jira error:", error);
      await respond({ response_type: "ephemeral", text: "Command failed. Please try again." });
    }
  });

  app.command("/calendar", async ({ command, ack, respond }) => {
    await ack();
    const text = (command.text ?? "").trim().toLowerCase();

    try {
      if (text !== "today") {
        await respond({ response_type: "ephemeral", text: "Usage: `/calendar today`" });
        return;
      }

      const calendar = new CalendarService();
      const events = await calendar.getTodayEvents();

      if (events.length === 0) {
        await respond({ response_type: "in_channel", text: "📅 No events scheduled for today." });
        return;
      }

      const lines = events.map((e, i) => {
        const start = new Date(e.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const end = new Date(e.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        return `${i + 1}. *${e.title}* — ${start} - ${end}`;
      });

      await respond({ response_type: "in_channel", text: `📅 *Today's Meetings:*\n${lines.join("\n")}` });
    } catch (error) {
      console.error("Slack Bolt /calendar error:", error);
      await respond({ response_type: "ephemeral", text: "Command failed. Please try again." });
    }
  });

  app.command("/agent", async ({ command, ack, respond, say }) => {
    console.log("AGENT HANDLER STARTED");
    const text = (command.text ?? "").trim();
    console.log(`AGENT text: "${text}"`);

    try {
      console.log("BEFORE ACK");
      await ack();
      console.log("AFTER ACK");

      if (!text) {
        console.log("BEFORE RESPOND (empty)");
        await respond({ response_type: "ephemeral", text: "Usage: `/agent <prompt>` — Example: `/agent hello`" });
        console.log("AFTER RESPOND (empty)");
        return;
      }

      if (text.toLowerCase() === "hello") {
        console.log("BEFORE SAY (hello)");
        await respond({
       response_type: "in_channel",
      text: "Hello! How can I assist you today?"
      }      );
        console.log("AFTER SAY (hello)");
        return;
      }

      console.log("BEFORE AI CALL");
      const ai = new AiService();
      const response = await ai.generateResponse(text);
      console.log("GOT AI RESPONSE, length:", response.length);
      console.log("BEFORE SAY (AI)");
      await respond({
      response_type: "in_channel",
      text: response
  });
      console.log("AFTER SAY (AI)");
    } catch (error: any) {
      console.error("=== AGENT CATCH START ===");
      console.error("error type:", typeof error);
      console.error("error constructor:", error?.constructor?.name);
      console.error("error keys:", Object.keys(error));
      console.error("error.message:", error?.message);
      console.error("error.status:", error?.status);
      console.error("error.stack:", error?.stack?.substring(0, 500));
      console.error("=== AGENT CATCH END ===");

      const errMsg = error?.message || String(error);
      let userMsg = "Command failed. Please try again.";
      if (errMsg.includes("AI_AUTH_FAILED")) {
        userMsg = "AI unavailable: Invalid API key. Check NVIDIA_API_KEY in .env";
      } else if (errMsg.includes("AI_QUOTA_EXCEEDED")) {
        userMsg = "AI unavailable: API quota exceeded.";
      } else if (errMsg.includes("AI_ERROR")) {
        userMsg = "AI unavailable. Please try again later.";
      }
      try {
        if (typeof respond === "function") {
          await respond({ response_type: "ephemeral", text: userMsg });
        }
      } catch (e) {
        console.error("AGENT FALLBACK RESPOND ALSO FAILED:", e);
      }
    }
  });

  await app.start();
  console.log("⚡ Slack Bolt Socket Mode connected");
}
