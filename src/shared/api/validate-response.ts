import type { z } from 'zod';
import { ApiError } from './http';

export function invalidResponse(): never {
  throw new ApiError('The response does not match the API contract.', 502, 'invalid-response');
}

export function validateResponse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : invalidResponse();
}
