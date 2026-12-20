// Medidor con las métricas reales de las fuentes de public/.
import type { FontFaces } from '../../../../src/domain/contracts/font-provider';
import type { FontFamilyId } from '../../../../src/domain/models/export-options';
import {
  type FaceMetrics,
  TextMeasurer,
} from '../../../../src/infrastructure/exporters/pdf/layout/text-measurer';
import {
  type FontMetrics,
  readFontMetrics,
} from '../../../../src/infrastructure/fonts/truetype-metrics';
import { loadPublicFontSet } from '../../public-fonts';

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
