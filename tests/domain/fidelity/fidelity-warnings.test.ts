import { describe, expect, it } from 'vitest';
import {
  fidelityReport,
  fidelityWarning,
} from '../../../src/domain/fidelity/fidelity-warnings';

describe('fidelity helpers', () => {
  it('omits an absent reference', () => {
    const warning = fidelityWarning('DEEP_NESTING_ADJUSTED', 'info', 'list');
    expect('reference' in warning).toBe(false);
  });

  it('keeps a given reference', () => {
    expect(
      fidelityWarning('GLYPH_UNSUPPORTED', 'warning', 'text', '😀'),
    ).toStrictEqual({
      code: 'GLYPH_UNSUPPORTED',
      severity: 'warning',
      nodeType: 'text',
      reference: '😀',
    });
  });

  it('flags whether the report has warnings', () => {
    expect(fidelityReport([]).hasWarnings).toBe(false);
    const warning = fidelityWarning('DEEP_NESTING_ADJUSTED', 'info', 'list');
    expect(fidelityReport([warning]).hasWarnings).toBe(true);
  });
});
