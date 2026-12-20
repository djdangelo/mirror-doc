import type { ConversionError, Result } from '../models/result';

export interface SourceFileReader {
  readText(file: Blob, name: string): Promise<Result<string, ConversionError>>;
  readBytes(
    file: Blob,
    name: string,
  ): Promise<Result<Uint8Array, ConversionError>>;
}
