import { LevelFormat, type NumberingDefinition } from 'docx';
import { type BulletShape } from '@shared/theme/tokens';
import { theme } from '@shared/constants/theme';
import { ORDERED_LEVEL_TEXT } from '@infrastructure/constants/docx';

export class DocxListNumbering {
  private orderedLists = 0;

  constructor(private readonly bulletFont: (glyph: string) => string) {}

  bullet(shape: BulletShape): NumberingDefinition {
    const glyph = theme.list.bulletGlyphs[shape];
    return {
      reference: `bullet-${shape}`,
      levels: [
        {
          level: 0,
          format: LevelFormat.BULLET,
          text: glyph,
          style: { run: { font: this.bulletFont(glyph) } },
        },
      ],
    };
  }

  ordered(start: number): NumberingDefinition {
    this.orderedLists += 1;
    return {
      reference: `ordered-${String(this.orderedLists)}`,
      levels: [
        {
          level: 0,
          format: LevelFormat.DECIMAL,
          text: ORDERED_LEVEL_TEXT,
          start,
        },
      ],
    };
  }
}
