import { describe, expect, it } from 'vitest';
import {
  BODY_FONTS,
  MONO_FONT,
  fontFilePath,
} from '../../../src/shared/theme/font-catalog';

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
