// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import type { ConvertMarkdownRequest } from '../../src/application/convert-markdown-use-case';
import type {
  PrepareDocumentRequest,
  PreparedDocument,
} from '../../src/application/prepare-document';
import type { ExportResult } from '../../src/domain/contracts/export-result';
import { fidelityWarning } from '../../src/domain/fidelity/fidelity-warnings';
import {
  type ConversionError,
  type Result,
  ok,
} from '../../src/domain/models/result';
import { MirrorDocApp } from '../../src/presentation/app';
import { PreviewFontLoader } from '../../src/presentation/preview/preview-fonts';
import { PreviewImageUrls } from '../../src/presentation/preview/preview-image-urls';
import { PreviewRenderer } from '../../src/presentation/preview/preview-renderer';
import { MemoryPreferences } from './memory-preferences';

// Prepara el documento con un "parser" trivial: cada línea es un párrafo.
const prepare = {
  requests: [] as PrepareDocumentRequest[],
  execute(request: PrepareDocumentRequest): Promise<PreparedDocument> {
    this.requests.push(request);
    const lines = request.rawMarkdown.split('\n').filter((line) => line !== '');
    return Promise.resolve({
      document: {
        blocks: lines.map((value) => ({
          type: 'paragraph' as const,
          children: [{ type: 'text' as const, value }],
        })),
        footnotes: [],
      },
      images: new Map(),
      warnings: lines.includes('raro')
        ? [
            fidelityWarning(
              'UNSUPPORTED_SYNTAX_SIMPLIFIED',
              'warning',
              'text',
              '<x>',
            ),
          ]
        : [],
    });
  },
};

let convertResult: Result<ExportResult, ConversionError>;
const convert = {
  requests: [] as ConvertMarkdownRequest[],
  execute(request: ConvertMarkdownRequest) {
    this.requests.push(request);
    return Promise.resolve(convertResult);
  },
};

const downloads: string[] = [];
const registeredFonts: string[] = [];
const fontRegistry = {
  register: (family: string, url: string) =>
    registeredFonts.push(`${family} ${url}`),
};
let timers: (() => void)[] = [];

const settle = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const mount = (preferences = new MemoryPreferences()): HTMLElement => {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  new MirrorDocApp({
    document,
    prepare,
    convert,
    downloader: { download: (name) => downloads.push(name) },
    fileReader: {
      readText: async (file) => ok(await file.text()),
      readBytes: async (file) => ok(new Uint8Array(await file.arrayBuffer())),
    },
    preferences,
    preview: {
      renderer: new PreviewRenderer(document),
      fonts: new PreviewFontLoader(fontRegistry, 'http://localhost/app/'),
      imageUrls: new PreviewImageUrls({
        create: () => 'blob:x',
        revoke: () => undefined,
      }),
    },
    timers: {
      set: (task) => timers.push(task),
      clear: () => {
        timers = [];
      },
    },
    navigatorLanguage: 'es-ES',
  }).mount(root);
  return root;
};

const type = (root: HTMLElement, text: string): void => {
  const editor = root.querySelector('textarea');
  if (editor === null) {
    throw new Error('sin editor');
  }
  editor.value = text;
  editor.dispatchEvent(new Event('input'));
};

const buttonWithText = (root: HTMLElement, text: string): HTMLButtonElement => {
  const button = [...root.querySelectorAll('button')].find(
    (candidate) => candidate.textContent === text,
  );
  if (button === undefined) {
    throw new Error(`sin botón ${text}`);
  }
  return button;
};

beforeEach(() => {
  prepare.requests = [];
  convert.requests = [];
  downloads.length = 0;
  registeredFonts.length = 0;
  timers = [];
  convertResult = ok({
    format: 'pdf',
    fileName: 'informe.pdf',
    blob: new Blob(['%PDF']),
    warnings: [fidelityWarning('GLYPH_UNSUPPORTED', 'warning', 'text', '😀')],
  });
});

describe('MirrorDocApp', () => {
  it('starts in the browser language with the empty preview', async () => {
    const root = mount();
    await settle();

    expect(document.documentElement.lang).toBe('es');
    expect(root.textContent).toContain('La vista previa aparecerá aquí.');
    expect(root.textContent).toContain('Sin advertencias.');
  });

  it('updates the preview and the warnings after typing stops', async () => {
    const root = mount();
    type(root, 'hola\nraro');
    expect(root.querySelector('.md-page')).toBeNull();

    for (const task of timers) {
      task();
    }
    await settle();

    expect(root.querySelector('.md-page')?.textContent).toBe('holararo');
    expect(root.textContent).toContain(
      'Hay sintaxis que no se puede reproducir igual (texto)',
    );
    expect(registeredFonts).toContain(
      'mirror-doc Liberation Sans http://localhost/app/fonts/liberation-sans/liberation-sans-bold.ttf',
    );
    expect(registeredFonts).toHaveLength(8);
  });

  it('downloads the export and shows its warnings', async () => {
    const root = mount();
    type(root, 'hola');
    buttonWithText(root, 'Descargar').click();
    await settle();

    expect(convert.requests[0]?.rawMarkdown).toBe('hola');
    expect(convert.requests[0]?.options.format).toBe('pdf');
    expect(downloads).toEqual(['informe.pdf']);
    expect(root.textContent).toContain('Se descargó informe.pdf.');
    expect(root.textContent).toContain('😀');
  });

  it('shows translated export errors', async () => {
    convertResult = {
      ok: false,
      error: { code: 'FONT_LOAD_FAILED', reference: 'lato' },
    };
    const root = mount();
    buttonWithText(root, 'Descargar').click();
    await settle();

    expect(downloads).toEqual([]);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudo cargar la fuente lato.',
    );
  });

  it('switches the language, saving the choice', async () => {
    const preferences = new MemoryPreferences();
    const root = mount(preferences);
    const select = root.querySelector('header select');
    if (!(select instanceof HTMLSelectElement)) {
      throw new Error('sin selector de idioma');
    }
    select.value = 'en';
    select.dispatchEvent(new Event('change'));
    await settle();

    expect(document.documentElement.lang).toBe('en');
    expect(buttonWithText(root, 'Download')).toBeDefined();
    expect(preferences.read('mirror-doc.language')).toBe('en');
  });

  it('saves export options and re-renders the preview with them', async () => {
    const preferences = new MemoryPreferences();
    const root = mount(preferences);
    const pageSize = [...root.querySelectorAll('select')].find((select) =>
      [...select.options].some((option) => option.value === 'legal'),
    );
    if (pageSize === undefined) {
      throw new Error('sin selector de página');
    }
    type(root, 'texto');
    pageSize.value = 'legal';
    pageSize.dispatchEvent(new Event('change'));
    await settle();

    expect(preferences.read('mirror-doc.page-size')).toBe('legal');
    expect(prepare.requests.at(-1)?.options.pageSize).toBe('legal');
    const page = root.querySelector('.md-page');
    expect(
      page instanceof HTMLElement &&
        page.style.getPropertyValue('--md-page-width'),
    ).toBe('215.9mm');
  });
});
