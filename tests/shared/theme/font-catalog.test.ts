import { describe, expect, it } from 'vitest';
import { fontFilePath } from '@shared/theme/font-catalog';
import { BODY_FONTS, MONO_FONT } from '@shared/constants/font-catalog';

describe('fontFilePath', () => {
  it('builds kebab-case paths relative to the site root', () => {
    expect(fontFilePath(BODY_FONTS.roboto, 'regular')).toBe(
      'fonts/roboto/roboto-regular.ttf',
    );
    expect(fontFilePath(MONO_FONT, 'boldItalic')).toBe(
      'fonts/liberation-mono/liberation-mono-bold-italic.ttf',
    );
  });
});
