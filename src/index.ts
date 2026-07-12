import express from "express";
import { JiraService } from "./services";
import { jiraConfig } from "./config/env";
import jiraRoutes from "./routes/jira.routes";
import slackRoutes from "./routes/slack.routes";
import gmailRoutes from "./routes/gmail.routes";
import githubRoutes from "./routes/github.routes";
import { startSlackBolt } from "./slack";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf.toString();
    },
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(jiraRoutes);
app.use(slackRoutes);
app.use(gmailRoutes);
app.use(githubRoutes);

async function main() {
  const jira = new JiraService();
  const project = await jira.getProject(jiraConfig.projectKey);
  console.log(`Project verified: ${project.key} - ${project.name}`);

  await Promise.all([
    startSlackBolt(),
    new Promise<void>((resolve) => {
      const server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        resolve();
      });
      server.on("error", (err) => {
        console.error("Server failed to start:", err);
        process.exit(1);
      });
    }),
  ]);
}

main().catch(console.error);

export { JiraService, app };
