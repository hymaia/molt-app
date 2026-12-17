/**
 * A minimal client for the Jira REST API v3 subset served by the fake Jira. Ready to use.
 * It reads JIRA_BASE_URL, JIRA_PROJECT and JIRA_TOKEN from .env (npm start loads it).
 * The token stays here, in your code: the model never needs it.
 */
const base = process.env.JIRA_BASE_URL?.replace(/\/+$/, '');
const token = process.env.JIRA_TOKEN;
export const projectKey = process.env.JIRA_PROJECT ?? '';

if (!base || !token || !projectKey) {
  throw new Error('Set JIRA_BASE_URL, JIRA_PROJECT and JIRA_TOKEN in .env');
}

export interface Issue {
  key: string;
  fields: {
    summary: string;
    description: string;
    reporter: { displayName: string };
    components: { name: string }[];
    priority: { name: string } | null;
    labels: string[];
  };
}

/** A failed call, with Jira's own error text: the agent can read it and correct its input. */
export class JiraError extends Error {}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${base}/rest/api/3${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { errorMessages?: string[]; errors?: Record<string, string> };
    const details = [...(error.errorMessages ?? []), ...Object.values(error.errors ?? {})].join(' ');
    throw new JiraError(`${method} ${path} failed (${response.status}): ${details || response.statusText}`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const getProject = () =>
  call<{ key: string; description: string; components: { name: string }[] }>('GET', `/project/${projectKey}`);

export async function untriagedIssues(): Promise<Issue[]> {
  const jql = encodeURIComponent(`project = ${projectKey} AND priority is EMPTY ORDER BY key`);
  return (await call<{ issues: Issue[] }>('GET', `/search/jql?jql=${jql}&maxResults=100`)).issues;
}

export const updateIssue = (key: string, fields: { components: { name: string }[]; priority: { name: string }; labels: string[] }) =>
  call<void>('PUT', `/issue/${key}`, { fields });

export const addComment = (key: string, body: string) => call<{ id: string }>('POST', `/issue/${key}/comment`, { body });
