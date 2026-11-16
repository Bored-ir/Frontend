import { z } from 'zod';
import { ApiHttpError } from '../api/http';
export function formErrors(error: unknown): Record<string, string> {
  if (error instanceof z.ZodError) {
    return Object.fromEntries(
      error.issues.map((issue) => [String(issue.path[0] ?? 'form'), issue.message]),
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
