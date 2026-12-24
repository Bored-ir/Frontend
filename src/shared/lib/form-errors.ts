import { ApiHttpError } from '../api/http';

type ValidationIssue = {
  path: PropertyKey[];
  message: string;
};

function isValidationIssue(issue: unknown): issue is ValidationIssue {
  if (issue === null || typeof issue !== 'object') return false;
  if (!('path' in issue) || !Array.isArray(issue.path)) return false;
  return 'message' in issue && typeof issue.message === 'string';
}

function validationIssues(error: unknown): ValidationIssue[] | null {
  if (!(error instanceof Error) || !('issues' in error) || !Array.isArray(error.issues)) {
    return null;
  }
  return error.issues.filter(isValidationIssue);
}

export function formErrors(error: unknown): Record<string, string> {
  const issues = validationIssues(error);
  if (issues) {
    return Object.fromEntries(
      issues.map((issue) => [String(issue.path[0] ?? 'form'), issue.message]),
    );
  }
  if (error instanceof ApiHttpError && error.body) {
    const fields: Record<string, string> = {};
    for (const [key, value] of Object.entries(error.body)) {
      if (Array.isArray(value) && typeof value[0] === 'string') fields[key] = value[0];
      else if (typeof value === 'string') fields[key] = value;
    }
    return { ...fields, form: error.message };
  }
  return {
    form:
      error instanceof Error && error.name !== 'AbortError'
        ? error.message
        : 'The request could not be completed.',
  };
}
