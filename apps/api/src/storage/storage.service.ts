import {
  CopyObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadUrlModel } from './storage.model';

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

@Injectable()
export class StorageService {
  private readonly bucketName: string;
  private readonly s3Client: S3Client;

  constructor(private readonly configService: ConfigService) {
    this.bucketName = this.configService.getOrThrow<string>('RAILWAY_STORAGE_BUCKET_NAME');

    this.s3Client = new S3Client({
      endpoint: this.configService.getOrThrow<string>('RAILWAY_STORAGE_BUCKET_ENDPOINT'),
      region: this.configService.getOrThrow<string>('RAILWAY_STORAGE_BUCKET_REGION'),
      credentials: {
        accessKeyId: this.configService.getOrThrow<string>('RAILWAY_STORAGE_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.getOrThrow<string>('RAILWAY_STORAGE_SECRET_ACCESS_KEY'),
      },
    });
  }

  async getFileDownloadUrl(key: string, attachment = false) {
    const presignedUrl = await getSignedUrl(
      this.s3Client,
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        ...(attachment && { ResponseContentDisposition: 'attachment' }),
      }),
      { expiresIn: 3600 },
    );
    return presignedUrl;
  }

  /** With `contentType`, S3 refuses the upload unless it's sent with exactly that type. */
  async getFileUploadUrl(
    key: string,
    contentType?: string,
    maxBytes = MAX_UPLOAD_BYTES,
  ): Promise<UploadUrlModel> {
    const { url, fields } = await createPresignedPost(this.s3Client, {
      Bucket: this.bucketName,
      Key: key,
      Expires: 600,
      ...(contentType && { Fields: { 'Content-Type': contentType } }),
      Conditions: [['content-length-range', 1, maxBytes]],
    });
    return {
      url,
      fields: Object.entries(fields).map(([name, value]) => ({ name, value })),
    };
  }

  async getUploadedFile(key: string) {
    try {
      const { ContentLength, ContentType, ETag } = await this.s3Client.send(
        new HeadObjectCommand({ Bucket: this.bucketName, Key: key }),
      );
      return { sizeBytes: ContentLength, mimeType: ContentType, etag: ETag };
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404)
        return null;
      throw error;
    }
  }

  async finalizeUpload(source: string, destination: string, etag: string) {
    try {
      await this.s3Client.send(
        new CopyObjectCommand({
          Bucket: this.bucketName,
          Key: destination,
          CopySource: `${this.bucketName}/${source.split('/').map(encodeURIComponent).join('/')}`,
          CopySourceIfMatch: etag,
        }),
      );
      return true;
    } catch (error) {
      if (
        error instanceof S3ServiceException &&
        [404, 412].includes(error.$metadata.httpStatusCode ?? 0)
      )
        return false;
      throw error;
    }
  }
}
