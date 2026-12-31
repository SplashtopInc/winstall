// Quote package IDs as standalone double-quoted arguments so shell metacharacters
// such as '&' and ',' stay literal in both cmd and PowerShell.
export function buildExportInstallCommand({ id, pinnedVersion, flags } = {}) {
  const versionFlag = pinnedVersion ? ` -v "${pinnedVersion}"` : "";
  const flagsPart = flags ? ` ${flags}` : "";
  return `winget install --id "${id}"${versionFlag} -e${flagsPart}`;
}

export function buildDetailCommand({ id, pinnedVersion, upgrade = false } = {}) {
  if (upgrade) {
    return `winget upgrade -e --id "${id}"`;
  }
  const versionFlag = pinnedVersion ? ` -v "${pinnedVersion}"` : "";
  return `winget install -e --id "${id}"${versionFlag}`;
}
