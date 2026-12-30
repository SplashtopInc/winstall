import { isLikePath, isLikedListPath } from "./engagementPaths.js";
import { authorizationFromSession, isOptionalUserJwtRequest } from "./optionalUserJwt.js";
import { getRuntimeConfig } from "./runtimeConfig.js";
import { searchRecordHeaders } from "./searchQueryRecord.js";
import { isTrendingPath } from "./trendingData.js";
import { requiresUserPackReadJwt } from "./userPackReads.js";

const PACK_RESOURCE = /^\/packs\/[^/]+$/;
const PACK_COPY = /^\/packs\/[^/]+\/copy$/;

function splitPath(path) {
  const raw = path == null ? "" : String(path);
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  const q = withSlash.indexOf("?");
  const pathname = (q === -1 ? withSlash : withSlash.slice(0, q)).replace(/\/$/, "") || "/";
  return { pathname };
}

function requiresUserJwt(method, pathname) {
  if (method === "POST" && pathname === "/packs") return true;
  if (requiresUserPackReadJwt(method, pathname)) return true;
  if (method === "GET" && isLikedListPath(pathname)) return true;
  if ((method === "PATCH" || method === "DELETE") && PACK_RESOURCE.test(pathname)) {
    return true;
  }
  if (method === "POST" && PACK_COPY.test(pathname)) return true;
  if (
    (method === "POST" || method === "DELETE" || method === "GET") &&
    isLikePath(pathname)
  ) {
    return true;
  }
  return false;
}

function prefersOptionalUserJwt(method, pathname) {
  if (isOptionalUserJwtRequest(method, pathname)) return true;
  if (
    method === "GET" &&
    PACK_RESOURCE.test(pathname) &&
    !isTrendingPath(pathname)
  ) {
    return true;
  }
  return false;
}

async function getBrowserSession() {
  if (typeof window === "undefined") return null;
  const { getSession } = await import("next-auth/react");
  return getSession();
}

async function authHeaders(method, pathname) {
  if (typeof window === "undefined") return {};
  const required = requiresUserJwt(method, pathname);
  const optional = prefersOptionalUserJwt(method, pathname);
  if (!required && !optional) return {};

  const session = await getBrowserSession();
  return authorizationFromSession(session, { required, optional });
}

/**
 * Helper method for requesting resources from the winstall-api.
 * @param {*} path - path of the resource
 * @param {*} givenOptions - any additional header options
 * @param {*} throwErr - flag to indicate whether an error should be thrown
 * @returns
 */
const fetchWinstallAPI = async (path, givenOptions, throwErr) => {
  const config = await getRuntimeConfig();
  const apiBase = (config.apiBase || "").replace(/\/$/, "");

  if (!apiBase) {
    console.warn(`[fetchWinstallAPI] no API configured, skipping ${path}`);
    return { response: null, error: null, status: null };
  }

  const urlPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${apiBase}${urlPath}`;
  const isDebug = process.env.WINSTALL_API_DEBUG === "1";
  const givenTimeout = Number(givenOptions?.timeoutMs);
  const timeoutMs =
    Number.isFinite(givenTimeout) && givenTimeout > 0
      ? givenTimeout
      : Number(process.env.WINSTALL_API_TIMEOUT_MS || 15000);
  const method = (givenOptions?.method || "GET").toUpperCase();
  const { pathname } = splitPath(urlPath);
  const canRetryAuth = typeof window !== "undefined" && requiresUserJwt(method, pathname);
  const recordSearch = Boolean(givenOptions?.recordSearch);

  let additionalOptions = { ...givenOptions };
  let headerOptions;

  if (additionalOptions) {
    headerOptions = { ...givenOptions?.headers };
    delete additionalOptions["headers"];
    delete additionalOptions.recordSearch;
    delete additionalOptions.timeoutMs;
  }

  let response, error, status;
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let recordHeaders = {};
    if (recordSearch) {
      let apiToken;
      let apiTokenExpires;
      if (typeof window !== "undefined") {
        const session = await getBrowserSession();
        apiToken = session?.apiToken;
        apiTokenExpires = session?.apiTokenExpires;
      }
      recordHeaders = searchRecordHeaders({
        recordSearch: true,
        apiToken,
        apiTokenExpires,
      });
    }

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const headers = {
        ...headerOptions,
        ...(await authHeaders(method, pathname)),
        ...recordHeaders,
      };

      // Quota is user-specific. Do not send it anonymously when the JWT is missing.
      if (
        method === "GET" &&
        pathname === "/packs/me/quota" &&
        !headers.Authorization
      ) {
        if (canRetryAuth && attempt === 0) {
          await getBrowserSession();
          continue;
        }
        error = "Authentication required";
        status = 401;
        break;
      }

      if (isDebug) {
        console.log(`[fetchWinstallAPI] request ${method} ${url} (timeout ${timeoutMs}ms)`);
      }

      const res = await fetch(url, {
        ...additionalOptions,
        method,
        headers,
        credentials: "omit",
        cache: "no-store",
        redirect: "follow",
        signal: controller.signal,
      });

      status = res.status;

      if (isDebug) {
        const elapsedMs = Date.now() - startedAt;
        console.log(`[fetchWinstallAPI] response ${res.status} ${res.statusText} ${url} (${elapsedMs}ms)`);
      }

      if (res.status === 401 && canRetryAuth && attempt === 0) {
        await getBrowserSession();
        continue;
      }

      if (!res.ok) {
        let errorBody;
        const contentType = res.headers.get("content-type");

        try {
          if (contentType && contentType.includes("application/json")) {
            errorBody = await res.json();
            error = errorBody.error || errorBody.message || res.statusText;
          } else {
            const textBody = await res.text();
            error = textBody || res.statusText;
            errorBody = { error: textBody };
          }
        } catch {
          error = res.statusText;
          errorBody = { error: res.statusText };
        }

        console.error(`[fetchWinstallAPI] ${res.status} ${res.statusText} ${url}`, errorBody);

        if (throwErr) {
          throw new Error(error);
        }
      } else {
        response = await res.json();
      }
      break;
    }
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    const errName = err?.name || "Error";

    console.error(`[fetchWinstallAPI] request failed ${url} (${elapsedMs}ms)`, err);
    error = errName === "AbortError" ? `Request timed out after ${timeoutMs}ms` : err.message;

    if (throwErr) {
      throw new Error(err);
    }
  } finally {
    clearTimeout(timeoutId);
  }

  return { response, error, status };
};

export default fetchWinstallAPI;
