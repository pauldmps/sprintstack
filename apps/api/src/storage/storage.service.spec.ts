import { HeadObjectCommand, S3Client, S3ServiceException } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { vi } from 'vitest';
import { StorageService } from './storage.service';

const service = new StorageService(
  new ConfigService({
    RAILWAY_STORAGE_BUCKET_NAME: 'files',
    RAILWAY_STORAGE_BUCKET_ENDPOINT: 'https://files.test',
    RAILWAY_STORAGE_BUCKET_REGION: 'test',
    RAILWAY_STORAGE_ACCESS_KEY_ID: 'test',
    RAILWAY_STORAGE_SECRET_ACCESS_KEY: 'test',
  }),
);

afterEach(() => vi.restoreAllMocks());

describe('StorageService upload verification', () => {
  it('returns the uploaded object metadata that callers can validate', async () => {
    const send = vi
      .spyOn(S3Client.prototype, 'send')
      .mockResolvedValue({ ContentLength: 10, ContentType: 'text/csv', ETag: '"v1"' });
    await expect(service.getUploadedFile('key')).resolves.toEqual({
      sizeBytes: 10,
      mimeType: 'text/csv',
      etag: '"v1"',
    });
    expect(send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand);
  });

  it('treats a missing object differently from a storage failure', async () => {
    const missing = new S3ServiceException({
      name: 'NotFound',
      $fault: 'client',
      $metadata: { httpStatusCode: 404 },
    });
    const unavailable = new Error('Storage unavailable');
    vi.spyOn(S3Client.prototype, 'send')
      .mockRejectedValueOnce(missing)
      .mockRejectedValueOnce(unavailable);
    await expect(service.getUploadedFile('key')).resolves.toBeNull();
    await expect(service.getUploadedFile('key')).rejects.toBe(unavailable);
  });
});
