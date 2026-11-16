/** Endpoint availability only; backend authorization remains authoritative for list writes. */
export function boardCapabilities(mode: 'api' | 'demo') {
  return { taskWrites: mode === 'demo', myWork: mode === 'demo', listWrites: true };
}
