import type { ContainerKind } from '@domain/models/document-visitor';
import { theme } from '@shared/constants/theme';

export const containerIndentPt = (kind: ContainerKind): number =>
  kind === 'list'
    ? theme.list.indentPt
    : theme.blockquote.barWidthPt + theme.blockquote.gapPt;

export const effectiveContainers = (
  containers: readonly ContainerKind[],
): readonly ContainerKind[] => containers.slice(0, theme.nesting.maxDepth);

export const nestedIndentPt = (containers: readonly ContainerKind[]): number =>
  effectiveContainers(containers).reduce(
    (total, kind) => total + containerIndentPt(kind),
    0,
  );
