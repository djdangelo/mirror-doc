import type { ResolvedImage } from '@domain/contracts/image-resolver';
import { theme } from '@shared/constants/theme';
import type {
  ContainerFrame,
  FlowUnit,
  IdSequence,
} from '@infrastructure/exporters/pdf/layout/flow';
import type {
  Piece,
  PieceFrame,
  TextStyle,
} from '@infrastructure/exporters/pdf/layout/inline-pieces';
import {
  type Line,
  breakLines,
} from '@infrastructure/exporters/pdf/layout/line-breaker';
import {
  lineHeightOf,
  renderLine,
} from '@infrastructure/exporters/pdf/layout/line-renderer';
import type { TextMeasurer } from '@infrastructure/exporters/pdf/layout/text-measurer';

export interface LayoutEnvironment {
  readonly measurer: TextMeasurer;
  readonly images: ReadonlyMap<string, ResolvedImage>;
  readonly pageContentHeight: number;
  readonly ids: IdSequence;
}

export interface BlockContext {
  readonly x: number;
  readonly width: number;
  readonly depth: number;
  readonly listDepth: number;
  readonly inListItem: boolean;
  readonly sizePt: number;
  readonly containers: readonly ContainerFrame[];
}

export const isNestable = (context: BlockContext): boolean =>
  context.depth < theme.nesting.maxDepth;

export const pieceFrame = (
  environment: LayoutEnvironment,
  maxWidth: number,
  sizePt: number,
): PieceFrame => ({
  images: environment.images,
  maxImageWidthPt: maxWidth,
  maxImageHeightPt:
    environment.pageContentHeight - sizePt * theme.typography.lineHeight,
});

export const wrapPieces = (
  environment: LayoutEnvironment,
  pieces: readonly Piece[],
  maxWidth: number,
  strut: TextStyle,
  preserveSpaces = false,
): readonly Line[] =>
  breakLines(pieces, environment.measurer, {
    maxWidth,
    strut,
    lineHeight: theme.typography.lineHeight,
    preserveSpaces,
  });

export const lineUnits = (
  environment: LayoutEnvironment,
  lines: readonly Line[],
  context: BlockContext,
  keepWithNext = false,
): readonly FlowUnit[] =>
  lines.map((line) => ({
    kind: 'content',
    height: lineHeightOf(line),
    commands: renderLine(line, context.x, 0, environment.measurer),
    containers: context.containers,
    keepWithNext,
    baseline: line.ascent,
  }));
