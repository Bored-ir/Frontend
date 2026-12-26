import { isCancelledError } from '@tanstack/react-query';
import { ApiError, ApiHttpError } from '../api/http';
import type { Source } from './report';

function isCancellation(error: unknown) {
  if (isCancelledError(error)) return true;
  if (!error || typeof error !== 'object' || !('name' in error)) return false;
  // jsdom and iframe exceptions can inherit from another window's Error.
  const brand = Object.prototype.toString.call(error);
  if (error instanceof DOMException || brand === '[object DOMException]') {
    return error.name === 'AbortError' || error.name === 'TimeoutError';
  }
  if (!(error instanceof Error) && brand !== '[object Error]') return false;
  return (
    error.name === 'AbortError' ||
    error.name === 'TimeoutError' ||
    error.name === 'CanceledError' ||
    error.name === 'CancelledError'
  );
}

export function classify(error: unknown, source: Source) {
  if (error instanceof ApiHttpError) {
    if (error instanceof ApiError && error.kind === 'invalid-response') return 'InvalidResponse';
    if (error instanceof ApiError && error.kind !== 'http') return;
    const status = error.status;
    if (!Number.isInteger(status) || status < 500 || status > 599) return;
    if (status === 503 && error.body?.fallback_provider === 'local') return;
    return status;
  }
  if (error instanceof Error && ['ContractError', 'ProfileContractError'].includes(error.name))
    return 'InvalidResponse';
  if (isCancellation(error)) return;
  if (error instanceof Error && ['ZodError', '$ZodError'].includes(error.name)) return;
  if (
    ['rejection', 'mutation', 'query'].includes(source) &&
    !navigator.onLine &&
    error instanceof TypeError
  )
    return;
  if (error instanceof TypeError) return 'TypeError';
  if (error instanceof ReferenceError) return 'ReferenceError';
  if (error instanceof RangeError) return 'RangeError';
  if (error instanceof SyntaxError) return 'SyntaxError';
  return 'ApplicationError';
}
