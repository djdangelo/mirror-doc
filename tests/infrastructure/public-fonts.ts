// Acceso a las TTF de public/ desde los tests, sin red.
import { readFileSync } from 'node:fs';
import type { FontSet } from '../../src/domain/contracts/font-provider';
import type { FontFamilyId } from '../../src/domain/models/export-options';
import { StaticFontProvider } from '../../src/infrastructure/fonts/static-font-provider';
import type { HttpFetch } from '../../src/infrastructure/http/fetch-bytes';

export const PUBLIC_BASE_URL = 'https://app.test/';

export const publicFile = (path: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    readFileSync(new URL(`../../public/${path}`, import.meta.url)),
  );

export const publicFetch: HttpFetch = (url) =>
  Promise.resolve(new Response(publicFile(url.slice(PUBLIC_BASE_URL.length))));

export const loadPublicFontSet = async (
  family: FontFamilyId,
): Promise<FontSet> => {
  const result = await new StaticFontProvider(
    PUBLIC_BASE_URL,
    publicFetch,
  ).load(family);
  if (!result.ok) {
    throw new Error(`No se pudo cargar ${family}`);
  }
  return result.value;
};
