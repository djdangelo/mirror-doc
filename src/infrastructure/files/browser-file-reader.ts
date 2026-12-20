import type { SourceFileReader } from '../../domain/contracts/source-file-reader';
import {
  type ConversionError,
  type Result,
  conversionError,
  err,
  ok,
} from '../../domain/models/result';

const readWith = async <T>(
  read: () => Promise<T>,
  name: string,
): Promise<Result<T, ConversionError>> => {
  try {
    return ok(await read());
  } catch {
    return err(conversionError('FILE_READ_FAILED', name));
  }
};

export class BrowserFileReader implements SourceFileReader {
  readText(file: Blob, name: string): Promise<Result<string, ConversionError>> {
    return readWith(() => file.text(), name);
  }

  readBytes(
    file: Blob,
    name: string,
  ): Promise<Result<Uint8Array, ConversionError>> {
    return readWith(async () => new Uint8Array(await file.arrayBuffer()), name);
  }
}
