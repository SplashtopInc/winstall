// S3 client utilities for generating pre-signed URLs

const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

let s3Client = null;
let s3Bucket = null;

function initS3Client() {
  const bucket = process.env.AWS_S3_BUCKET;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_ACCESS_KEY_SECRET;
  const region = process.env.AWS_REGION || 'us-east-1';
  const endpoint = process.env.AWS_ENDPOINT;

  if (!bucket || !accessKeyId || !secretAccessKey) {
    console.log('[S3] S3 not configured, pre-signed URLs will not be generated');
    return null;
  }

  if (!s3Client) {
    const clientConfig = {
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    };

    // Support S3-compatible services via a custom endpoint
    if (endpoint) {
      clientConfig.endpoint = endpoint;
      clientConfig.forcePathStyle = true; // Most S3-compatible services expect path-style addressing
      console.log(`[S3] Using custom endpoint: ${endpoint}`);
    }

    s3Client = new S3Client(clientConfig);
    s3Bucket = bucket;
    console.log('[S3] S3 client initialized');
  }

  return s3Client;
}

function isS3Configured() {
  return s3Client !== null && s3Bucket !== null;
}

// Uploads go to a per-build staging key; only the server writes the shared installers/ key
async function generatePutPresignedUrl(uploadId, expiresIn = 900) {
  if (!s3Client || !s3Bucket) {
    return null;
  }

  const key = `uploads/${uploadId}.exe`;

  const command = new PutObjectCommand({
    Bucket: s3Bucket,
    Key: key,
    ContentType: 'application/octet-stream',
  });

  const url = await getSignedUrl(s3Client, command, { expiresIn });
  return url;
}

async function generateGetPresignedUrl(taskId, filename = 'installer.exe', expiresIn = 3600) {
  if (!s3Client || !s3Bucket) {
    return null;
  }

  const key = `installers/${taskId}.exe`;

  const command = new GetObjectCommand({
    Bucket: s3Bucket,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${filename}"`,
  });

  const url = await getSignedUrl(s3Client, command, { expiresIn });
  return url;
}

// Copy a staged upload to the shared cache key with server credentials, then drop the staging object
async function promoteUpload(uploadId, taskId) {
  if (!s3Client || !s3Bucket) {
    return false;
  }

  const sourceKey = `uploads/${uploadId}.exe`;

  await s3Client.send(new CopyObjectCommand({
    Bucket: s3Bucket,
    Key: `installers/${taskId}.exe`,
    CopySource: `${s3Bucket}/${sourceKey}`,
  }));

  try {
    await s3Client.send(new DeleteObjectCommand({
      Bucket: s3Bucket,
      Key: sourceKey,
    }));
  } catch (err) {
    // Lifecycle rules clean up leftovers; a failed delete must not fail the build
    console.error(`[S3] Failed to delete staged upload ${sourceKey}:`, err);
  }

  return true;
}

async function checkS3FileExists(taskId) {
  if (!s3Client || !s3Bucket) {
    return false;
  }

  const key = `installers/${taskId}.exe`;

  try {
    await s3Client.send(new HeadObjectCommand({
      Bucket: s3Bucket,
      Key: key,
    }));
    return true;
  } catch (err) {
    if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
      return false;
    }
    throw err;
  }
}

module.exports = {
  initS3Client,
  isS3Configured,
  generatePutPresignedUrl,
  generateGetPresignedUrl,
  promoteUpload,
  checkS3FileExists,
};
