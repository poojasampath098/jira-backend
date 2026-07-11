import { Router, Request, Response } from "express";
import { JiraService, GmailService, CalendarService, AiService } from "../services";
import { jiraConfig } from "../config/env";

const router = Router();

router.post("/api/slack/commands", async (req: Request, res: Response) => {
  console.log("SLACK REQUEST:", req.body);
  try {
    const text = (req.body.text ?? "").trim();
    const command = req.body.command;

    if (!command) {
      res.status(400).json({
        response_type: "ephemeral",
        text: "Missing slash command payload",
      });
      return;
    }

    const lower = text.toLowerCase();

    if (lower.startsWith("create")) {
      const title = text.slice("create".length).trim();

      if (!title) {
        res.json({
          response_type: "ephemeral",
          text: "Please provide a title after `create`. Example: `/jira create Login Bug`",
        });
        return;
      }

      const jira = new JiraService();

      const issue = await jira.createIssue({
        fields: {
          project: { key: jiraConfig.projectKey },
          summary: title,
          issuetype: { name: "Task" },
        },
      });

      res.json({
        response_type: "in_channel",
        text: `✅ Jira Issue Created: ${issue.key}`,
      });
      return;
    }

    if (lower.startsWith("email")) {
      const rest = text.slice("email".length).trim();
      const spaceIndex = rest.indexOf(" ");

      if (spaceIndex === -1) {
        res.json({
          response_type: "ephemeral",
          text: "Please provide a receiver email and message. Example: `/jira email recipient@example.com Your message here`",
        });
        return;
      }

      const receiverEmail = rest.slice(0, spaceIndex).trim();
      const message = rest.slice(spaceIndex + 1).trim();

      if (!receiverEmail || !receiverEmail.includes("@")) {
        res.json({
          response_type: "ephemeral",
          text: "Please provide a valid receiver email address.",
        });
        return;
      }

      if (!message) {
        res.json({
          response_type: "ephemeral",
          text: "Please provide a message after the email address.",
        });
        return;
      }

      const gmail = new GmailService();
      await gmail.sendEmail(receiverEmail, "Jira Slack Notification", message);

      res.json({
        response_type: "in_channel",
        text: `✅ Email sent to ${receiverEmail}`,
      });
      return;
    }

    if (command === "/calendar" && lower === "today") {
      const calendar = new CalendarService();
      const events = await calendar.getTodayEvents();

      if (events.length === 0) {
        res.json({
          response_type: "in_channel",
          text: "📅 No events scheduled for today.",
        });
        return;
      }

      const lines = events.map((e, i) => {
        const start = new Date(e.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const end = new Date(e.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        return `${i + 1}. *${e.title}* — ${start} - ${end}`;
      });

      res.json({
        response_type: "in_channel",
        text: `📅 *Today's Meetings:*\n${lines.join("\n")}`,
      });
      return;
    }

    if (command === "/agent") {
      if (!text) {
        res.json({
          response_type: "ephemeral",
          text: "Usage: `/agent <prompt>` — Example: `/agent hello`",
        });
        return;
      }

      if (lower === "hello") {
        res.json({
          response_type: "in_channel",
          text: "Hello! How can I assist you today?",
        });
        return;
      }

      const ai = new AiService();
      const response = await ai.generateResponse(text);

      res.json({
        response_type: "in_channel",
        text: response,
      });
      return;
    }

    res.json({
      response_type: "ephemeral",
      text: "Usage: `/jira create <issue title>` or `/jira email <receiver_email> <message>` or `/calendar today` or `/agent <prompt>`",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Slack command error:", message);

    res.json({
      response_type: "ephemeral",
      text: "Command failed. Please try again.",
    });
  }
});

export default router;
