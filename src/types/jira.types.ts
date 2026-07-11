export interface JiraIssueFields {
  summary: string;
  description?: string;
  issuetype: { name: string };
  project: { key: string };
  priority?: { name: string };
  assignee?: { accountId: string };
  labels?: string[];
}

export interface CreateIssuePayload {
  fields: JiraIssueFields;
}

export interface JiraIssue {
  id: string;
  key: string;
  self: string;
  fields: {
    summary: string;
    description: string | null;
    status: { name: string };
    assignee: { displayName: string } | null;
    created: string;
    updated: string;
  };
}

export interface JiraSearchResult {
  expand: string;
  startAt: number;
  maxResults: number;
  total: number;
  issues: JiraIssue[];
}

export interface JiraProject {
  id: string;
  key: string;
  name: string;
  self: string;
}

export interface JiraIssueType {
  id: string;
  name: string;
  description?: string;
  subtask: boolean;
}

export interface JiraCreateMetaIssueTypes {
  values: JiraIssueType[];
}
