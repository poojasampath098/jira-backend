import { Router, Request, Response } from "express";
import { JiraService } from "../services";
import { jiraConfig } from "../config/env";

const router = Router();

interface CreateIssueBody {
  title?: string;
}

router.post("/api/jira/create", async (req: Request, res: Response) => {
  try {
    const { title } = req.body as CreateIssueBody;

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      res.status(400).json({ error: "title is required and must be a non-empty string" });
      return;
    }

    const jira = new JiraService();

    const issue = await jira.createIssue({
      fields: {
        project: { key: jiraConfig.projectKey },
        summary: title.trim(),
        issuetype: { name: "Task" },
      },
    });

    res.json({ issue: issue.key });
  } catch (error) {
    res.status(500).json({ error: "Failed to create Jira issue" });
  }
});

export default router;
