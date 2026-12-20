// Métricas falsas: todos los caracteres miden medio em, para cálculos exactos en los tests.
import type { FontMetrics } from '../../../../src/infrastructure/fonts/truetype-metrics';
import {
  type FaceMetrics,
  TextMeasurer,
} from '../../../../src/infrastructure/exporters/pdf/layout/text-measurer';

const fixed: FontMetrics = {
  ascent: 0.8,
  descent: 0.2,
  advance: () => 0.5,
};

const faces: FaceMetrics = {
  regular: fixed,
  bold: fixed,
  italic: fixed,
  boldItalic: fixed,
};

export const fixedMeasurer = new TextMeasurer({ body: faces, mono: faces });
