import test from "node:test";
import assert from "node:assert/strict";
import fetchWinstallAPI from "../utils/fetchWinstallAPI.js";

function withEnv(vars, fn) {
  const previous = {};
  for (const key of Object.keys(vars)) {
    previous[key] = process.env[key];
    if (vars[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = vars[key];
    }
  }

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of Object.keys(vars)) {
        if (previous[key] === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = previous[key];
        }
      }
    });
}

function mockHangingFetch(onCall) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (url, options = {}) => {
    onCall(url, options);
    return new Promise((_, reject) => {
      options.signal?.addEventListener("abort", () => {
        const err = new Error("Aborted");
        err.name = "AbortError";
        reject(err);
      });
    });
  };
  return () => {
    globalThis.fetch = originalFetch;
  };
}

test("timeoutMs overrides default timeout and is stripped from fetch options", async () => {
  await withEnv(
    {
      WINSTALL_API_BASE: "https://api.example.com",
      WINSTALL_API_INTERNAL_BASE: undefined,
      WINSTALL_API_TIMEOUT_MS: "5000",
    },
    async () => {
      let capturedOptions = null;
      const restore = mockHangingFetch((_, options) => {
        capturedOptions = options;
      });

      try {
        const result = await fetchWinstallAPI("/apps/related/VideoLAN.VLC?limit=4", {
          timeoutMs: 25,
        });
        assert.ok(capturedOptions);
        assert.equal("timeoutMs" in capturedOptions, false);
        assert.equal(result.response, undefined);
        assert.match(result.error, /25ms/);
      } finally {
        restore();
      }
    }
  );
});

test("omitting timeoutMs uses WINSTALL_API_TIMEOUT_MS default", async () => {
  await withEnv(
    {
      WINSTALL_API_BASE: "https://api.example.com",
      WINSTALL_API_INTERNAL_BASE: undefined,
      WINSTALL_API_TIMEOUT_MS: "35",
    },
    async () => {
      const restore = mockHangingFetch(() => {});
      try {
        const result = await fetchWinstallAPI("/apps/VideoLAN.VLC");
        assert.equal(result.response, undefined);
        assert.match(result.error, /35ms/);
      } finally {
        restore();
      }
    }
  );
});
