import { Router, Request, Response } from "express";
import { GmailService } from "../services";

const router = Router();

interface SendEmailBody {
  to?: string;
  subject?: string;
  body?: string;
}

router.post("/api/gmail/send", async (req: Request, res: Response) => {
  try {
    const { to, subject, body } = req.body as SendEmailBody;

    if (!to || typeof to !== "string") {
      res.status(400).json({ error: "to is required" });
      return;
    }

    if (!subject || typeof subject !== "string") {
      res.status(400).json({ error: "subject is required" });
      return;
    }

    if (!body || typeof body !== "string") {
      res.status(400).json({ error: "body is required" });
      return;
    }

    const gmail = new GmailService();
    await gmail.sendEmail(to, subject, body);

    res.json({ success: true, message: "Email sent successfully" });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Gmail send error:", message);
    res.status(500).json({ error: "Failed to send email" });
  }
});

export default router;
