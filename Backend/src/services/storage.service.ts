import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Readable } from "stream";
import { env } from "../config/env";

const client = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
  // Newer SDK versions add extra checksums by default, which some
  // S3-compatible providers reject. Only send them when required.
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

export async function putObject(key: string, body: Buffer, contentType: string) {
  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
}

// Used by workers later to stream a file instead of loading it all in memory
export async function getObjectStream(key: string): Promise<Readable> {
  const res = await client.send(
    new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key })
  );
  if (!res.Body) {
    throw new Error(`Object has no body: ${key}`);
  }
  return res.Body as Readable;
}

export async function deleteObject(key: string) {
  await client.send(
    new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key })
  );
}

export async function getDownloadUrl(
  key: string,
  filename: string,
  expiresInSeconds = 300
): Promise<string> {
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
    }),
    { expiresIn: expiresInSeconds }
  );
}