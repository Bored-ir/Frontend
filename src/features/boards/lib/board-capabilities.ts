/** Endpoint availability only; backend authorization remains authoritative. */
export function boardCapabilities(mode: 'api' | 'demo') {
  return {
    taskWrites: true,
    myWork: mode === 'demo',
    listWrites: true,
    /** Live OpenAPI has no card attachment/cover/start-date/label-color endpoints. */
    cardAttachments: mode === 'demo',
    cardCover: mode === 'demo',
    cardStartDate: mode === 'demo',
    labelColors: mode === 'demo',
  };
}
