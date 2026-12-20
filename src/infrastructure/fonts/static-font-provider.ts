import type {
  FontFaces,
  FontProvider,
  FontSet,
} from '@domain/contracts/font-provider';
import type { FontFamilyId } from '@domain/models/export-options';
import { type ConversionError, type Result, ok } from '@domain/models/result';
import { type FontFamilyEntry } from '@shared/theme/font-catalog';
import { BODY_FONTS, MONO_FONT } from '@shared/constants/font-catalog';
import { type HttpFetch, fetchBytes } from '@infrastructure/http/fetch-bytes';
import { loadFontFaces } from '@infrastructure/fonts/font-faces-loader';

export class StaticFontProvider implements FontProvider {
  private readonly cache = new Map<
    string,
    Promise<Result<FontFaces, ConversionError>>
  >();

  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: HttpFetch,
  ) {}

  async load(
    fontFamily: FontFamilyId,
  ): Promise<Result<FontSet, ConversionError>> {
    const [body, mono] = await Promise.all([
      this.faces(BODY_FONTS[fontFamily]),
      this.faces(MONO_FONT),
    ]);
    if (!body.ok) {
      return body;
    }
    if (!mono.ok) {
      return mono;
    }
    return ok({ body: body.value, mono: mono.value });
  }

  private faces(
    entry: FontFamilyEntry,
  ): Promise<Result<FontFaces, ConversionError>> {
    const cached = this.cache.get(entry.directory);
    if (cached !== undefined) {
      return cached;
    }
    const loading = loadFontFaces(entry, (path) => this.fetchFile(path)).then(
      (result) => {
        if (!result.ok) {
          this.cache.delete(entry.directory);
        }
        return result;
      },
    );
    this.cache.set(entry.directory, loading);
    return loading;
  }

  private async fetchFile(path: string): Promise<Uint8Array | undefined> {
    const fetched = await fetchBytes(this.fetcher, `${this.baseUrl}${path}`);
    return fetched?.data;
  }
}
