// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrowserDownloadService } from '../../../src/infrastructure/exporters/browser-download-service';

describe('BrowserDownloadService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('clicks a temporary link to the blob and releases its URL later', () => {
    vi.useFakeTimers();
    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mirror-doc/1');
    const revokeObjectURL = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockReturnValue(undefined);
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
    });
    const blob = new Blob(['content']);

    new BrowserDownloadService(document).download('notes.pdf', blob);

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.download).toBe('notes.pdf');
    expect(clicked[0]?.href).toBe('blob:mirror-doc/1');
    expect(document.body.querySelector('a')).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.runAllTimers();

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mirror-doc/1');
  });
});
