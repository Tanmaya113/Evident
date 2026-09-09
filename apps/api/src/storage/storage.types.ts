/**
 * Storage abstraction shared by all storage backends.
 *
 * Providers must implement byte upload/delete plus stream helpers so the
 * transcription orchestrator can read media regardless of the backing store
 * (local disk vs S3-compatible object storage).
 */
export interface StorageProvider {
  /**
   * Persist an uploaded file and return its storage key.
   * @param file - The uploaded file buffer from Multer.
   * @param folder - Sub-folder within the storage root ('media' | 'transcripts').
   */
  upload(
    file: Express.Multer.File,
    folder: 'media' | 'transcripts',
  ): Promise<string>;

  /** Remove a previously stored file identified by its storage key. */
  delete(storageKey: string): Promise<void>;

  /**
   * Read the entire object as a Buffer.
   * Preferred way for consumers to fetch file bytes in a backend-agnostic way.
   */
  download(storageKey: string): Promise<Buffer>;

  /** Check whether an object exists. */
  exists(storageKey: string): Promise<boolean>;
}
