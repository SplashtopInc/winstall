const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const { randomUUID } = require('node:crypto');
const babel = require('next/dist/compiled/babel/core');

// Contract tests for the builder callback: only HTTP status codes and response bodies are asserted.

process.env.WINSTALL_BUILDER_WEBHOOK = 'http://builder.invalid/webhook';
process.env.WINSTALL_PUBLIC_URL = 'https://canonical.winstall.test';
process.env.AWS_S3_BUCKET = 'mock-bucket';
process.env.AWS_ACCESS_KEY_ID = 'mock-key';
process.env.AWS_ACCESS_KEY_SECRET = 'mock-secret';
delete process.env.REDIS_HOST;
delete process.env.REDIS_PORT;

function loadNextApiRoute(filePath) {
  const code = fs.readFileSync(filePath, 'utf8');
  const transformed = babel.transformSync(code, {
    filename: filePath,
    presets: ['next/babel'],
  });

  const m = new Module(filePath);
  m.filename = filePath;
  m.paths = Module._nodeModulePaths(filePath);
  m._compile(transformed.code, filePath);
  return m.exports.default;
}

function createMockRes() {
  return {
    statusCode: null,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.data = body;
      return this;
    },
    setHeader() {
      return this;
    },
    send(body) {
      this.data = body;
      return this;
    },
  };
}

// S3 is an external dependency: mock it at the client boundary
const s3ClientModule = require('../utils/s3Client');
const mockS3Client = s3ClientModule.initS3Client();
let stagedUploadExists = true;
mockS3Client.send = async (command) => {
  const name = command.constructor.name;
  if (name === 'HeadObjectCommand') {
    const err = new Error('NotFound');
    err.name = 'NotFound';
    throw err;
  }
  if (name === 'CopyObjectCommand' && !stagedUploadExists) {
    const err = new Error('NoSuchKey');
    err.name = 'NoSuchKey';
    throw err;
  }
  return {};
};

// The builder webhook is an external dependency: capture what the builder would receive
const dispatchedBuilds = [];
global.fetch = async (_url, options) => {
  dispatchedBuilds.push(new URLSearchParams(options.body));
  return { ok: true, status: 200 };
};

const installerHandler = loadNextApiRoute(require.resolve('../pages/api/installer.js'));
const statusHandler = loadNextApiRoute(require.resolve('../pages/api/installer/status.js'));
const callbackHandler = loadNextApiRoute(require.resolve('../pages/api/installer/callback.js'));

async function requestBuild() {
  const config = { version: '0.0.1', apps: [{ id: `callback.${randomUUID()}`, name: 'Callback' }] };
  const res = createMockRes();
  await installerHandler({ method: 'POST', headers: {}, body: { config } }, res);
  assert.equal(res.statusCode, 202);
  const callbackUrl = new URL(dispatchedBuilds.at(-1).get('url_callback'));
  return { config, taskId: res.data.taskId, callbackUrl };
}

async function callCallback(query) {
  const res = createMockRes();
  await callbackHandler({ method: 'GET', query }, res);
  return res;
}

async function queryStatus(taskId) {
  const res = createMockRes();
  await statusHandler({ method: 'GET', query: { taskId } }, res);
  return res;
}

test.beforeEach(() => {
  stagedUploadExists = true;
});

test('callback without a token or with a wrong token is rejected and the task stays in progress', async () => {
  const { taskId } = await requestBuild();

  const missing = await callCallback({ taskId });
  assert.equal(missing.statusCode, 403);

  const wrong = await callCallback({ taskId, token: 'not-the-token' });
  assert.equal(wrong.statusCode, 403);

  const status = await queryStatus(taskId);
  assert.equal(status.statusCode, 202);
});

test('callback with the dispatched URL completes the task and status returns a download URL', async () => {
  const { taskId, callbackUrl } = await requestBuild();

  const res = await callCallback(Object.fromEntries(callbackUrl.searchParams));
  assert.equal(res.statusCode, 200);

  const status = await queryStatus(taskId);
  assert.equal(status.statusCode, 200);
  assert.equal(typeof status.data.downloadUrl, 'string');
});

test('callback token cannot be replayed', async () => {
  const { callbackUrl } = await requestBuild();
  const query = Object.fromEntries(callbackUrl.searchParams);

  const first = await callCallback(query);
  assert.equal(first.statusCode, 200);

  const replay = await callCallback(query);
  assert.equal(replay.statusCode, 404);
});

test('callback fails when the staged upload is missing and the task can be rebuilt', async () => {
  const { config, taskId, callbackUrl } = await requestBuild();
  stagedUploadExists = false;

  const res = await callCallback(Object.fromEntries(callbackUrl.searchParams));
  assert.equal(res.statusCode, 500);
  assert.equal(res.data.error, 'Callback processing failed.');
  assert.equal(typeof res.data.correlationId, 'string');

  const status = await queryStatus(taskId);
  assert.equal(status.statusCode, 404);

  const buildsBefore = dispatchedBuilds.length;
  const retry = createMockRes();
  await installerHandler({ method: 'POST', headers: {}, body: { config } }, retry);
  assert.equal(retry.statusCode, 202);
  assert.equal(dispatchedBuilds.length, buildsBefore + 1);
});
