const { randomUUID, randomBytes } = require('node:crypto');
const { initRedisClient, getClient } = require('../../utils/redisClient');
const { initS3Client, generatePutPresignedUrl, generateGetPresignedUrl, checkS3FileExists } = require('../../utils/s3Client');
const { computeInstallerHash } = require('../../utils/installerHash');
const { getSiteOrigin } = require('../../utils/helpers');

let redisInitialized = false;
let s3Initialized = false;

async function ensureClientsInitialized() {
	if (!redisInitialized) {
		await initRedisClient();
		redisInitialized = true;
	}
	if (!s3Initialized) {
		initS3Client();
		s3Initialized = true;
	}
}

export default async function handler(req, res) {
	if (req.method !== 'POST') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	const builderBase = process.env.WINSTALL_BUILDER_BASE;
	const builderWebhook = process.env.WINSTALL_BUILDER_WEBHOOK;

	if (!builderBase && !builderWebhook) {
		return res.status(500).json({ error: 'Installer builder not configured' });
	}

	await ensureClientsInitialized();

	let cacheKey = null;

	try {
		const { config, filename } = req.body || {};
		const webhookProjectName = process.env.WINSTALL_BUILDER_PROJECT_NAME || "Winstall_Installer_Builder";
		const webhookVersion = process.env.WINSTALL_BUILDER_VERSION || "v0.9.1.0";
		const webhookRcUpdateId = process.env.WINSTALL_BUILDER_RC_UPDATE_ID || "129";

		const taskId = computeInstallerHash({
			projectName: webhookProjectName,
			version: webhookVersion,
			rcUpdateId: webhookRcUpdateId,
			config,
		});

		const redisClient = getClient();
		cacheKey = `installer:task:${taskId}`;
		const siteOrigin = getSiteOrigin();
		const statusUrlObj = siteOrigin ? new URL('/api/installer/status', siteOrigin) : new URL('/api/installer/status', 'http://localhost');
		statusUrlObj.searchParams.set('taskId', taskId);
		if (filename) statusUrlObj.searchParams.set('fileName', filename);
		const statusUrl = siteOrigin ? statusUrlObj.toString() : statusUrlObj.pathname + statusUrlObj.search;

		console.log('[Installer] TaskId (Hash):', taskId);

		// 1. S3 content cache check
		const cachedFileExists = await checkS3FileExists(taskId);
		if (cachedFileExists) {
			console.log('[Installer] Cache Hit for TaskId:', taskId);
			const downloadUrl = await generateGetPresignedUrl(taskId, filename || `winstall-${taskId}.exe`, 3600);
			if (downloadUrl) {
				return res.status(200).json({
					taskId,
					downloadUrl,
					cached: true,
				});
			}
		}

		// 2. Request coalescing: check if this hash is already being built
		const currentTaskStatus = await redisClient.get(cacheKey);
		if (currentTaskStatus === '0') {
			console.log('[Installer] Task already in progress for TaskId:', taskId);
			return res.status(202).json({
				taskId,
				statusUrl,
				message: 'Installer generation in progress',
			});
		}

		await redisClient.setEx(cacheKey, 3600, '0');
		if (!siteOrigin) {
			return res.status(500).json({ error: 'Public origin not configured' });
		}
		// Per-build staging key and one-time callback token; only the callback holder can complete the task
		const uploadId = randomUUID();
		const callbackToken = randomBytes(32).toString('base64url');
		await redisClient.setEx(`installer:upload:${taskId}`, 3600, JSON.stringify({ uploadId, callbackToken }));
		const callbackUrlObj = new URL('/api/installer/callback', siteOrigin);
		callbackUrlObj.searchParams.set('taskId', taskId);
		callbackUrlObj.searchParams.set('token', callbackToken);
		const callbackUrl = callbackUrlObj.toString();
		const uploadUrl = await generatePutPresignedUrl(uploadId, 900);
		if (uploadUrl) {
			// Presigned and callback URLs are bearer credentials; only log them in development
			if (process.env.NODE_ENV === 'development') {
				console.log('[Installer] S3 PutPresignUrl:', uploadUrl);
				console.log('[Installer] CallbackUrl:', callbackUrl);
			} else {
				console.log('[Installer] S3 PutPresignUrl generated for TaskId:', taskId);
			}
		}
		if (process.env.NODE_ENV === 'development') {
			console.log('[Installer] Config:', JSON.stringify(config, null, 2));
		}

		if (builderWebhook) {
			const webhookParams = new URLSearchParams();

			const webhookAuthId = process.env.WINSTALL_BUILDER_WEBHOOK_AUTH_ID;
			const webhookAuthSecret = process.env.WINSTALL_BUILDER_WEBHOOK_AUTH_SECRET;
			const webhookSleepTime = process.env.WINSTALL_BUILDER_SLEEP_TIME || "0";

			if (webhookAuthId) webhookParams.append('user_id', webhookAuthId);
			if (webhookAuthSecret) webhookParams.append('token', webhookAuthSecret);
			if (webhookSleepTime) webhookParams.append('sleep_time', webhookSleepTime);
			if (webhookProjectName) webhookParams.append('project_name', webhookProjectName);
			if (webhookVersion) webhookParams.append('version', webhookVersion);
			if (webhookRcUpdateId) webhookParams.append('rc_update_id', webhookRcUpdateId);

			webhookParams.append('filename', filename || `winstall-${taskId}.exe`);

			if (uploadUrl) {
				webhookParams.append('url_upload', uploadUrl);
			}
			webhookParams.append('url_callback', callbackUrl);
			webhookParams.append('installer_config', JSON.stringify(config));

			const webhookHeaders = {};
			if (webhookAuthId && webhookAuthSecret) {
				webhookHeaders.Authorization = `Basic ${Buffer.from(`${webhookAuthId}:${webhookAuthSecret}`).toString('base64')}`;
			}

			if (process.env.NODE_ENV === 'development') {
				console.log('[Installer] WebhookUrl:', builderWebhook);
			} else {
				console.log('[Installer] WebhookUrl:', new URL(builderWebhook).hostname);
			}
			console.log('[Installer] InstallerVersion:', webhookVersion);

			const webhookResponse = await fetch(builderWebhook, {
				method: 'POST',
				headers: webhookHeaders,
				body: webhookParams,
			});

			if (!webhookResponse.ok) {
				// The response body may echo request secrets; keep it out of non-development logs
				let detail = '';
				if (process.env.NODE_ENV === 'development') {
					detail = `: ${(await webhookResponse.text()).slice(0, 500)}`;
				} else {
					// Release the unread body so the connection is not held until GC
					await webhookResponse.body?.cancel();
				}
				throw new Error(`Webhook request failed (${webhookResponse.status})${detail}`);
			}
		} else {
			const payload = {
				config,
			};

			if (uploadUrl) {
				payload.upload = {
					upload_url: uploadUrl,
					callback_url: callbackUrl,
				};
			}

			const url = `${builderBase}/installer`;
			if (process.env.NODE_ENV === 'development') {
				console.log('[Installer] BuilderUrl:', url);
			}

			const response = await fetch(url, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			const contentType = response.headers.get('content-type');

			if (contentType?.includes('application/octet-stream')) {
				const buffer = await response.arrayBuffer();

				res.setHeader('Content-Type', 'application/octet-stream');

				await redisClient.del(cacheKey);

				return res.status(200).send(Buffer.from(buffer));
			}
		}

		console.log('[Installer] StatusUrl:', statusUrl);

		return res.status(202).json({
			taskId,
			statusUrl,
			message: 'Installer generation in progress',
		});
	} catch (error) {
		const correlationId = randomUUID();
		console.error(`[Installer][Error ID: ${correlationId}] Route Error:`, error);

		if (cacheKey) {
			try {
				const redisClient = getClient();
				await redisClient.del(cacheKey);
			} catch (cleanupError) {
				console.error(`[Installer][Error ID: ${correlationId}] Cleanup error:`, cleanupError);
			}
		}

		return res.status(500).json({
			error: 'An unexpected error occurred while processing your request.',
			correlationId,
		});
	}
}
