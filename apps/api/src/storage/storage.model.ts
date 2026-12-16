/** One form field S3 expects alongside the file in a presigned POST. */
export interface UploadUrlFieldModel {
  name: string;
  value: string;
}

/** A presigned S3 POST: send `fields` as form data before the `file` part, to `url`. */
export interface UploadUrlModel {
  url: string;
  fields: UploadUrlFieldModel[];
}
