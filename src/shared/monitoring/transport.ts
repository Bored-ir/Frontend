import { makeFetchTransport } from '@sentry/browser';
import {
  createEventEnvelope,
  getEnvelopeEndpointWithUrlEncodedAuth,
  makeDsn,
  uuid4,
  type Event,
} from '@sentry/core';

export function createSender(dsn: string) {
  const components = makeDsn(dsn);
  if (!components) return;
  const transport = makeFetchTransport(
    {
      url: getEnvelopeEndpointWithUrlEncodedAuth(components),
      fetchOptions: { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' },
      recordDroppedEvent: () => {},
    },
    globalThis.fetch.bind(globalThis),
  );
  return (event: Event) => transport.send(createEventEnvelope({ ...event, event_id: uuid4() }));
}
