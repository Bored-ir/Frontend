import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom has no layout or top-layer implementation. Browser tests verify those behaviors.
if (typeof HTMLDialogElement !== 'undefined')
  Object.defineProperties(HTMLDialogElement.prototype, {
    show: {
      value() {
        this.setAttribute('open', '');
      },
      configurable: true,
    },
    showModal: {
      value() {
        this.setAttribute('open', '');
      },
      configurable: true,
    },
    close: {
      value() {
        this.removeAttribute('open');
      },
      configurable: true,
    },
  });
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
  });
}

afterEach(cleanup);
