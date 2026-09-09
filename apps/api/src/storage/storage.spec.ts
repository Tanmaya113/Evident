import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';
import { StorageProvider } from './storage.types';
import { StorageModule } from './storage.module';

function makeMulterFile(
  overrides: Partial<Express.Multer.File> = {},
): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname: 'clip.mp3',
    encoding: '7bit',
    mimetype: 'audio/mpeg',
    size: 3,
    buffer: Buffer.from('abc'),
    stream: undefined as never,
    destination: '',
    filename: '',
    path: '',
    ...overrides,
  };
}

describe('StorageModule provider selection', () => {
  function makeModule(env: Record<string, string>): Promise<TestingModule> {
    return Test.createTestingModule({
      imports: [StorageModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) => env[key] ?? null,
      })
      .compile();
  }

  it('provides LocalStorageProvider when STORAGE_PROVIDER=LOCAL', async () => {
    const module = await makeModule({ STORAGE_PROVIDER: 'LOCAL' });
    const provider = module.get<StorageProvider>('STORAGE_PROVIDER');
    expect(provider).toBeInstanceOf(LocalStorageProvider);
  });

  it('defaults to LocalStorageProvider when STORAGE_PROVIDER is unset', async () => {
    const module = await makeModule({});
    const provider = module.get<StorageProvider>('STORAGE_PROVIDER');
    expect(provider).toBeInstanceOf(LocalStorageProvider);
  });

  it('provides S3StorageProvider when STORAGE_PROVIDER=S3', async () => {
    const module = await makeModule({
      STORAGE_PROVIDER: 'S3',
      STORAGE_S3_BUCKET: 'evident-test-bucket',
    });
    const provider = module.get<StorageProvider>('STORAGE_PROVIDER');
    expect(provider).toBeInstanceOf(S3StorageProvider);
  });

  it('rejects S3 provider without a bucket', async () => {
    await expect(makeModule({ STORAGE_PROVIDER: 'S3' })).rejects.toThrow(
      'STORAGE_S3_BUCKET is required when STORAGE_PROVIDER=S3',
    );
  });
});

describe('LocalStorageProvider file operations', () => {
  let provider: LocalStorageProvider;
  const testRoot = 'storage-test-tmp';

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [StorageModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) =>
          key === 'STORAGE_PROVIDER'
            ? 'LOCAL'
            : key === 'STORAGE_LOCAL_DIR'
              ? testRoot
              : null,
      })
      .compile();
    provider = module.get<LocalStorageProvider>('STORAGE_PROVIDER');
  });

  it('uploads, downloads, and deletes a file', async () => {
    const file = makeMulterFile();
    const storageKey = await provider.upload(file, 'media');

    expect(storageKey).toMatch(/^media\/[0-9a-f-]{36}\.mp3$/i);

    const downloaded = await provider.download(storageKey);
    expect(downloaded.toString()).toBe('abc');

    expect(await provider.exists(storageKey)).toBe(true);

    await provider.delete(storageKey);
    expect(await provider.exists(storageKey)).toBe(false);
  });

  it('delete is idempotent for missing files', async () => {
    await expect(
      provider.delete('media/does-not-exist.mp3'),
    ).resolves.toBeUndefined();
  });

  it('download throws for missing files', async () => {
    await expect(
      provider.download('media/does-not-exist.mp3'),
    ).rejects.toThrow();
  });
});
