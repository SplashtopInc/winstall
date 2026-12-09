import getEffectiveConfig from "./getEffectiveConfig.js";
import { getPinnedInstallVersion } from "./installVersion.js";

export function buildInstallerOptions(sourceFilters = {}) {
  const options = {
    silent: true,
  };

  if (sourceFilters["--interactive"]) {
    delete options.silent;
    options.interactive = true;
  } else if (sourceFilters["--silent"]) {
    options.silent = true;
    delete options.interactive;
  }

  if (sourceFilters["--force"]) options.force = true;
  if (sourceFilters["--scope"]) options.scope = sourceFilters["--scope"];
  if (sourceFilters["--log"]) options.log = sourceFilters["--log"];
  if (sourceFilters["--location"]) options.location = sourceFilters["--location"];
  if (sourceFilters["--override"]) options.override = sourceFilters["--override"];

  return options;
}

export function buildInstallerConfig(apps, filters = {}, command = "install") {
  return {
    version: "0.0.1",
    apps: (apps || []).map((app) => {
      const entry = {
        name: app.name,
        id: app._id,
        command,
        options: buildInstallerOptions(
          getEffectiveConfig(filters, app.installOptions)
        ),
      };

      if (command === "install") {
        const version = getPinnedInstallVersion(app);
        if (version) entry.version = version;
      }

      return entry;
    }),
  };
}

function downloadFile(url, filename = null) {
  const a = document.createElement("a");
  a.href = url;
  if (filename) {
    a.download = filename;
  }
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Hand the first-response outcome to the caller right away, before polling.
 * Never lets a reporting failure break the download.
 */
function reportBuildResolved(onBuildResolved, cached) {
  if (typeof onBuildResolved !== "function") return;
  try {
    onBuildResolved({ cached });
  } catch (error) {
    // Reporting is best effort and must not affect the download.
  }
}

async function pollStatus(statusUrl, timeoutMs = 60000) {
  const startTime = Date.now();
  const pollInterval = 1000;

  while (Date.now() - startTime < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, pollInterval));

    const statusResponse = await fetch(statusUrl);

    if (statusResponse.status === 200) {
      const data = await statusResponse.json();
      if (data.downloadUrl) {
        downloadFile(data.downloadUrl);
        return;
      }
    } else if (statusResponse.status === 202) {
      continue;
    } else if (statusResponse.status === 404) {
      throw new Error("Task not found or expired");
    } else {
      const errorData = await statusResponse.json();
      throw new Error(errorData.error || "Status check failed");
    }
  }

  throw new Error("timeout");
}

export function installerFilename(apps) {
  const appSlug = (apps[0]?._id || "apps")
    .replace(/\./g, "_");
  return `winstall-${appSlug}${apps.length > 1 ? "-etc" : ""}.exe`;
}

export async function downloadInstantInstaller(
  apps,
  filters = {},
  command = "install",
  onBuildResolved
) {
  if (!apps || apps.length === 0) {
    throw new Error("No apps selected");
  }

  const config = buildInstallerConfig(apps, filters, command);
  const filename = installerFilename(apps);

  const response = await fetch("/api/installer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      config,
      filename,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const data = await response.json();
    if (data.downloadUrl) {
      reportBuildResolved(onBuildResolved, true);
      downloadFile(data.downloadUrl);
      return;
    }
    if (data.statusUrl) {
      reportBuildResolved(onBuildResolved, false);
      await pollStatus(data.statusUrl);
      return;
    }
    throw new Error(data.error || "Invalid response: missing downloadUrl or statusUrl");
  }

  reportBuildResolved(onBuildResolved, false);

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  downloadFile(url, filename);
  window.URL.revokeObjectURL(url);
}
