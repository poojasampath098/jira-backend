import axios, { AxiosInstance, AxiosError } from "axios";
import { jiraConfig } from "../config/env";
import {
  CreateIssuePayload,
  JiraIssue,
  JiraSearchResult,
  JiraProject,
  JiraIssueType,
  JiraCreateMetaIssueTypes,
} from "../types/jira.types";

export class JiraService {
  private client: AxiosInstance;

  constructor() {
    const auth = Buffer.from(
      `${jiraConfig.username}:${jiraConfig.apiToken}`
    ).toString("base64");

    this.client = axios.create({
      baseURL: jiraConfig.baseUrl,
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<unknown>) => {
        if (error.response?.data) {
          console.error(
            "Jira API error:",
            JSON.stringify(error.response.data, null, 2)
          );
        }
        return Promise.reject(error);
      }
    );
  }

  async createIssue(payload: CreateIssuePayload): Promise<JiraIssue> {
    const { data } = await this.client.post<JiraIssue>(
      "/rest/api/3/issue",
      payload
    );
    return data;
  }

  async getIssue(issueKey: string): Promise<JiraIssue> {
    const { data } = await this.client.get<JiraIssue>(
      `/rest/api/3/issue/${issueKey}`
    );
    return data;
  }

  async searchIssues(jql: string): Promise<JiraSearchResult> {
    const { data } = await this.client.post<JiraSearchResult>(
      "/rest/api/3/search",
      { jql, maxResults: 50 }
    );
    return data;
  }

  async updateIssue(
    issueKey: string,
    fields: Partial<CreateIssuePayload["fields"]>
  ): Promise<void> {
    await this.client.put(`/rest/api/3/issue/${issueKey}`, { fields });
  }

  async deleteIssue(issueKey: string): Promise<void> {
    await this.client.delete(`/rest/api/3/issue/${issueKey}`);
  }

  async getProject(projectKey: string): Promise<JiraProject> {
    const { data } = await this.client.get<JiraProject>(
      `/rest/api/3/project/${projectKey}`
    );
    return data;
  }

  async getIssueTypes(projectKey: string): Promise<JiraCreateMetaIssueTypes> {
    const { data } = await this.client.get(
      `/rest/api/3/issue/createmeta/${projectKey}/issuetypes`
    );

    console.log("Full getIssueTypes response:", JSON.stringify(data, null, 2));

    let types: JiraIssueType[] = [];

    if (Array.isArray(data)) {
      types = data;
    } else if (data?.values) {
      types = data.values;
    } else if (data?.projects?.[0]?.issuetypes) {
      types = data.projects[0].issuetypes;
    }

    return { values: types };
  }
}
