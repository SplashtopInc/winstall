const test = require("node:test");
const assert = require("node:assert/strict");

test("buildExportInstallCommand quotes id and handles version and flags", async () => {
  const { buildExportInstallCommand } = await import("../utils/wingetCommand.js");

  assert.equal(
    buildExportInstallCommand({
      id: "AT&T.GlobalNetworkClient",
      pinnedVersion: "",
      flags: "--silent",
    }),
    'winget install --id "AT&T.GlobalNetworkClient" -e --silent'
  );

  assert.equal(
    buildExportInstallCommand({
      id: "AT&T.GlobalNetworkClient",
      pinnedVersion: "10.0.1",
      flags: "--silent --force",
    }),
    'winget install --id "AT&T.GlobalNetworkClient" -v "10.0.1" -e --silent --force'
  );

  assert.equal(
    buildExportInstallCommand({
      id: "IDMComputerSolutions,Inc.UltraEdit",
      pinnedVersion: "",
      flags: "",
    }),
    'winget install --id "IDMComputerSolutions,Inc.UltraEdit" -e'
  );
});

test("buildDetailCommand quotes id and omits -v on upgrade", async () => {
  const { buildDetailCommand } = await import("../utils/wingetCommand.js");

  assert.equal(
    buildDetailCommand({
      id: "AT&T.GlobalNetworkClient",
      pinnedVersion: "",
      upgrade: false,
    }),
    'winget install -e --id "AT&T.GlobalNetworkClient"'
  );

  assert.equal(
    buildDetailCommand({
      id: "AT&T.GlobalNetworkClient",
      pinnedVersion: "10.0.1",
      upgrade: false,
    }),
    'winget install -e --id "AT&T.GlobalNetworkClient" -v "10.0.1"'
  );

  assert.equal(
    buildDetailCommand({
      id: "AT&T.GlobalNetworkClient",
      pinnedVersion: "10.0.1",
      upgrade: true,
    }),
    'winget upgrade -e --id "AT&T.GlobalNetworkClient"'
  );
});
