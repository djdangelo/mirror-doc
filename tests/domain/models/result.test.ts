import { describe, expect, it } from 'vitest';
import { conversionError, err, ok } from '../../../src/domain/models/result';

describe('result helpers', () => {
  it('builds success and failure values', () => {
    expect(ok(3)).toEqual({ ok: true, value: 3 });
    expect(err('boom')).toEqual({ ok: false, error: 'boom' });
  });

  it('omits the reference instead of setting it to undefined', () => {
    expect(conversionError('EXPORT_FAILED')).toStrictEqual({
      code: 'EXPORT_FAILED',
    });
    expect('reference' in conversionError('EXPORT_FAILED')).toBe(false);
    expect(conversionError('FONT_LOAD_FAILED', 'roboto')).toStrictEqual({
      code: 'FONT_LOAD_FAILED',
      reference: 'roboto',
    });
  });
});
