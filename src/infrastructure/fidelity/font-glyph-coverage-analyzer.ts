import type { FontFaces, FontSet } from '@domain/contracts/font-provider';
import {
  type FidelityWarning,
  type GlyphCoverageAnalyzer,
  fidelityWarning,
} from '@domain/fidelity/fidelity-warnings';
import type { DocumentModel, NodeType } from '@domain/models/document-ast';
import { visitDocument } from '@domain/models/document-visitor';
import {
  FIRST_PRINTABLE_CODE_POINT,
  DELETE_CODE_POINT,
} from '@infrastructure/constants/fidelity';

const isControl = (codePoint: number): boolean =>
  codePoint < FIRST_PRINTABLE_CODE_POINT || codePoint === DELETE_CODE_POINT;

class MissingGlyphs {
  private readonly byNodeType = new Map<NodeType, Set<string>>();

  check(text: string, faces: FontFaces, nodeType: NodeType): void {
    for (const character of text) {
      const codePoint = character.codePointAt(0);
      if (
        codePoint !== undefined &&
        !isControl(codePoint) &&
        !faces.supportedCodePoints.has(codePoint)
      ) {
        this.missingFor(nodeType).add(character);
      }
    }
  }

  warnings(): readonly FidelityWarning[] {
    return [...this.byNodeType.entries()].map(([nodeType, characters]) =>
      fidelityWarning(
        'GLYPH_UNSUPPORTED',
        'warning',
        nodeType,
        [...characters].join(' '),
      ),
    );
  }

  private missingFor(nodeType: NodeType): Set<string> {
    const existing = this.byNodeType.get(nodeType);
    if (existing !== undefined) {
      return existing;
    }
    const created = new Set<string>();
    this.byNodeType.set(nodeType, created);
    return created;
  }
}

export class FontGlyphCoverageAnalyzer implements GlyphCoverageAnalyzer {
  analyze(document: DocumentModel, fonts: FontSet): readonly FidelityWarning[] {
    const missing = new MissingGlyphs();
    visitDocument(document, {
      block: (node) => {
        if (node.type === 'codeBlock') {
          missing.check(node.code, fonts.mono, 'codeBlock');
        }
      },
      inline: (node) => {
        if (node.type === 'text') {
          missing.check(node.value, fonts.body, 'text');
        }
        if (node.type === 'inlineCode') {
          missing.check(node.value, fonts.mono, 'inlineCode');
        }
      },
    });
    return missing.warnings();
  }
}
