import { Router, Request, Response } from "express";
import { GitHubService } from "../services/github.service";
import { JiraService } from "../services";
import { jiraConfig } from "../config/env";

const router = Router();

router.post("/api/github/webhook", async (req: Request, res: Response) => {
  try {
    const event = req.headers["x-github-event"] as string | undefined;
    const signature = req.headers["x-hub-signature-256"] as string | undefined;

    const github = new GitHubService();
    const rawBody = (req as any).rawBody as string | undefined;
    const payload = req.body as any;

    if (event === "push") {
      if (!rawBody || !signature || !github.verifySignature(rawBody, signature)) {
        res.status(401).json({ error: "Invalid signature" });
        return;
      }

      const repo = payload.repository?.full_name ?? "unknown";
      const ref: string = payload.ref ?? "";
      const branch = ref.replace("refs/heads/", "");
      const pusher = payload.pusher?.name ?? "unknown";
      const commitMessage = payload.head_commit?.message ?? "no message";

      await github.sendPushNotification(repo, branch, pusher, commitMessage);

      res.status(200).json({ received: true });
      return;
    }

    if (event !== "workflow_run") {
      res.status(200).json({ received: true });
      return;
    }

    if (!rawBody || !signature) {
      res.status(400).json({ error: "Missing signature or body" });
      return;
    }

    if (!github.verifySignature(rawBody, signature)) {
      res.status(401).json({ error: "Invalid signature" });
      return;
    }

    if (payload.action !== "completed" || payload.workflow_run?.conclusion !== "failure") {
      res.status(200).json({ received: true });
      return;
    }

    const repo = payload.repository?.full_name ?? "unknown";
    const workflowName = payload.workflow_run?.name ?? "unknown";
    const branch = payload.workflow_run?.head_branch ?? "unknown";
    const runUrl = payload.workflow_run?.html_url ?? "";

    const summary = `Build Failure: ${workflowName} on ${branch}`;
    const description = [
      `Repository: ${repo}`,
      `Workflow: ${workflowName}`,
      `Branch: ${branch}`,
      `Run: ${runUrl}`,
    ].join("\n");

    const jira = new JiraService();
    const issue = await jira.createIssue({
      fields: {
        project: { key: jiraConfig.projectKey },
        summary,
        description,
        issuetype: { name: "Bug" },
      },
    });

    await github.sendSlackNotification(repo, issue.key);

    res.status(200).json({
      received: true,
      issue: issue.key,
    });
  } catch (error) {
    console.error("GitHub webhook error:", error);
    res.status(500).json({ error: "Webhook processing failed" });
  }
});

export default router;
