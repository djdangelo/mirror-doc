import { describe, expect, it } from 'vitest';
import {
  exportFileName,
  toKebabCase,
} from '../../src/application/export-file-name';

describe('exportFileName', () => {
  it('uses the loaded file name without its extension', () => {
    expect(exportFileName('Notas Finales.md', 'Ignorado', 'pdf')).toBe(
      'Notas Finales.pdf',
    );
  });

  it('drops directories and only the last extension', () => {
    expect(exportFileName('docs/guia.v2.md', undefined, 'docx')).toBe(
      'guia.v2.docx',
    );
    expect(exportFileName('C:\\docs\\guia.md', undefined, 'docx')).toBe(
      'guia.docx',
    );
  });

  it('falls back to the kebab-case title for pasted text', () => {
    expect(exportFileName(undefined, 'Guía de Instalación 2.0', 'pdf')).toBe(
      'guia-de-instalacion-2-0.pdf',
    );
  });

  it('falls back to the title when the file name is only an extension', () => {
    expect(exportFileName('.md', 'Hola', 'pdf')).toBe('hola.pdf');
  });

  it('falls back to mirror-doc when nothing else is usable', () => {
    expect(exportFileName(undefined, undefined, 'pdf')).toBe('mirror-doc.pdf');
    expect(exportFileName(undefined, '中文标题', 'docx')).toBe(
      'mirror-doc.docx',
    );
  });
});

describe('toKebabCase', () => {
  it('removes accents and collapses separators', () => {
    expect(toKebabCase('  ¡Año Nuevo,  Ñandú!  ')).toBe('ano-nuevo-nandu');
  });
});
