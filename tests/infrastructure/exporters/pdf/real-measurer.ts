// Medidor con las métricas reales de las fuentes de public/.
import type { FontFaces } from '@domain/contracts/font-provider';
import type { FontFamilyId } from '@domain/models/export-options';
import {
  type FaceMetrics,
  TextMeasurer,
} from '@infrastructure/exporters/pdf/layout/text-measurer';
import {
  type FontMetrics,
  readFontMetrics,
} from '@infrastructure/fonts/truetype-metrics';
import { loadPublicFontSet } from '@tests/infrastructure/public-fonts';

const metricsOf = (data: Uint8Array): FontMetrics => {
  const metrics = readFontMetrics(data);
  if (metrics === undefined) {
    throw new Error('Fuente ilegible');
  }
  return metrics;
};

const faceMetrics = (faces: FontFaces): FaceMetrics => ({
  regular: metricsOf(faces.regular),
  bold: metricsOf(faces.bold),
  italic: metricsOf(faces.italic),
  boldItalic: metricsOf(faces.boldItalic),
});

export const realMeasurer = async (
  family: FontFamilyId,
): Promise<TextMeasurer> => {
  const fonts = await loadPublicFontSet(family);
  return new TextMeasurer({
    body: faceMetrics(fonts.body),
    mono: faceMetrics(fonts.mono),
  });
};
