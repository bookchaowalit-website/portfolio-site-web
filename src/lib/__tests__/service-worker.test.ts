// PORTFOLIO-SITE-WEB-1/-2: the service worker must never make the page throw. A failed fetch of
// /sw.js is expected sometimes (offline, blocked by the browser), and a missing registration
// must not be read.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { registerServiceWorker, SW_URL } from "../service-worker.ts";

type Call = { url: string; options: RegistrationOptions | undefined };

function container(
  register: (url: string, options?: RegistrationOptions) => Promise<unknown>,
  calls: Call[] = [],
) {
  return {
    register: async (url: string, options?: RegistrationOptions) => {
      calls.push({ url, options });
      return register(url, options);
    },
  } as unknown as ServiceWorkerContainer;
}

function fakeNavigator(serviceWorker: ServiceWorkerContainer | undefined) {
  return { serviceWorker } as unknown as Navigator;
}

function recordingLog() {
  const warnings: unknown[][] = [];
  return { log: { warn: (...args: unknown[]) => void warnings.push(args) }, warnings };
}

describe("registerServiceWorker", () => {
  it("registers /sw.js at the site root and returns the registration", async () => {
    const calls: Call[] = [];
    const registration = { scope: "https://bookchaowalit.com/" };
    const result = await registerServiceWorker(
      fakeNavigator(container(async () => registration, calls)),
      recordingLog().log,
    );
    assert.equal(result, registration);
    assert.equal(SW_URL, "/sw.js");
    assert.deepEqual(calls, [{ url: "/sw.js", options: { scope: "/" } }]);
  });

  it("a fetch that fails (network error, blocked) resolves to undefined and only logs a warning", async () => {
    const { log, warnings } = recordingLog();
    const failing = container(async () => {
      throw new TypeError("An unknown error occurred when fetching the script.");
    });
    const result = await registerServiceWorker(fakeNavigator(failing), log);
    assert.equal(result, undefined);
    assert.equal(warnings.length, 1);
  });

  it("register() that resolves to undefined does not throw", async () => {
    const { log, warnings } = recordingLog();
    const result = await registerServiceWorker(fakeNavigator(container(async () => undefined)), log);
    assert.equal(result, undefined);
    assert.equal(warnings.length, 0);
  });

  it("a navigator whose serviceWorker getter throws (sandboxed frame) resolves to undefined", async () => {
    const { log, warnings } = recordingLog();
    const sandboxed = {
      get serviceWorker(): ServiceWorkerContainer {
        throw new DOMException("Service worker is disabled because the context is sandboxed.", "SecurityError");
      },
    } as unknown as Navigator;
    assert.equal(await registerServiceWorker(sandboxed, log), undefined);
    assert.equal(warnings.length, 1);
  });

  it("does nothing where service workers are not supported", async () => {
    const { log, warnings } = recordingLog();
    assert.equal(await registerServiceWorker(fakeNavigator(undefined), log), undefined);
    assert.equal(warnings.length, 0);
  });
});
