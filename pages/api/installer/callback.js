const { randomUUID, createHash, timingSafeEqual } = require('node:crypto');
const { initRedisClient, getClient } = require('../../../utils/redisClient');
const { initS3Client, promoteUpload } = require('../../../utils/s3Client');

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

// Constant-time comparison; hashing first keeps both buffers the same length
function tokenMatches(provided, expected) {
	if (typeof provided !== 'string' || typeof expected !== 'string') {
		return false;
	}
	const providedHash = createHash('sha256').update(provided).digest();
	const expectedHash = createHash('sha256').update(expected).digest();
	return timingSafeEqual(providedHash, expectedHash);
}

function parseUploadRecord(value) {
	try {
		const record = JSON.parse(value);
		return record && typeof record === 'object' ? record : null;
	} catch {
		return null;
	}
}

export default async function handler(req, res) {
	if (req.method !== 'GET') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	const { taskId, token } = req.query;

	if (!taskId) {
		return res.status(400).json({ error: 'taskId is required' });
	}

	await ensureClientsInitialized();

	const redisClient = getClient();
	const cacheKey = `installer:task:${taskId}`;
	const uploadKey = `installer:upload:${taskId}`;
	let tokenAccepted = false;

	try {
		const exists = await redisClient.get(cacheKey);

		if (exists === null) {
			return res.status(404).json({ error: 'Task not found' });
		}

		const uploadValue = await redisClient.get(uploadKey);
		if (uploadValue === null) {
			return res.status(404).json({ error: 'Task not found' });
		}

		const upload = parseUploadRecord(uploadValue);
		if (!upload || !tokenMatches(token, upload.callbackToken)) {
			return res.status(403).json({ error: 'Invalid callback token' });
		}

		// Invalidate the token before promoting so it cannot be replayed
		tokenAccepted = true;
		await redisClient.del(uploadKey);
		await promoteUpload(upload.uploadId, taskId);

		const uploadedAt = Math.floor(Date.now() / 1000);
		await redisClient.setEx(cacheKey, 3600, uploadedAt.toString());

		console.log(`[Installer] Task ${taskId} uploaded at ${uploadedAt}`);

		return res.status(200).json({ success: true });
	} catch (error) {
		const correlationId = randomUUID();
		console.error(`[Installer][Error ID: ${correlationId}] Callback Error:`, error);

		// Clear the task so the next request rebuilds instead of polling a build that cannot complete
		if (tokenAccepted) {
			try {
				await redisClient.del(cacheKey);
			} catch (cleanupError) {
				console.error(`[Installer][Error ID: ${correlationId}] Cleanup error:`, cleanupError);
			}
		}

		return res.status(500).json({
			error: 'Callback processing failed.',
			correlationId,
		});
	}
}
