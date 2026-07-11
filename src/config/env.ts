import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

interface JiraConfig {
  baseUrl: string;
  username: string;
  apiToken: string;
  projectKey: string;
}

interface GmailConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  user: string;
}

function getEnvOrThrow(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const jiraConfig: JiraConfig = {
  baseUrl: getEnvOrThrow("JIRA_BASE_URL"),
  username: getEnvOrThrow("JIRA_USERNAME"),
  apiToken: getEnvOrThrow("JIRA_API_TOKEN"),
  projectKey: getEnvOrThrow("JIRA_PROJECT_KEY"),
};

export const gmailConfig: GmailConfig = {
  clientId: getEnvOrThrow("GMAIL_CLIENT_ID"),
  clientSecret: getEnvOrThrow("GMAIL_CLIENT_SECRET"),
  refreshToken: getEnvOrThrow("GMAIL_REFRESH_TOKEN"),
  user: getEnvOrThrow("GMAIL_USER"),
};

interface CalendarConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

export const calendarConfig: CalendarConfig = {
  clientId: getEnvOrThrow("GOOGLE_CLIENT_ID"),
  clientSecret: getEnvOrThrow("GOOGLE_CLIENT_SECRET"),
  refreshToken: getEnvOrThrow("GOOGLE_CALENDAR_REFRESH_TOKEN"),
};

interface AiConfig {
  apiKey: string;
}

export const aiConfig: AiConfig = {
  apiKey: getEnvOrThrow("OPENAI_API_KEY"),
};

interface GitHubConfig {
  webhookSecret: string;
}

interface SlackConfig {
  webhookUrl: string;
}

export const githubConfig: GitHubConfig = {
  webhookSecret: getEnvOrThrow("GITHUB_WEBHOOK_SECRET"),
};

export const slackConfig: SlackConfig = {
  webhookUrl: getEnvOrThrow("SLACK_WEBHOOK_URL"),
};
