import type { FontFaceStyle } from '../../../../domain/contracts/font-provider';
import type { FontMetrics } from '../../../fonts/truetype-metrics';
import type { FontRef, FontRole } from './draw-commands';

export type FaceMetrics = Readonly<Record<FontFaceStyle, FontMetrics>>;

export type FontMetricsSet = Readonly<Record<FontRole, FaceMetrics>>;

export class TextMeasurer {
  constructor(private readonly metrics: FontMetricsSet) {}

  width(text: string, font: FontRef, sizePt: number): number {
    const face = this.face(font);
    let total = 0;
    for (const character of text) {
      total += face.advance(character.codePointAt(0) ?? 0);
    }
    return total * sizePt;
  }

  ascent(font: FontRef, sizePt: number): number {
    return this.face(font).ascent * sizePt;
  }

  descent(font: FontRef, sizePt: number): number {
    return this.face(font).descent * sizePt;
  }

  private face(font: FontRef): FontMetrics {
    return this.metrics[font.role][font.face];
  }
}
