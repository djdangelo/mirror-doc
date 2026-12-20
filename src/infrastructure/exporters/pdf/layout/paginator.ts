import { theme } from '@shared/constants/theme';
import {
  type DrawCommand,
  translateCommands,
} from '@infrastructure/exporters/pdf/layout/draw-commands';
import type {
  ContainerFrame,
  FlowUnit,
} from '@infrastructure/exporters/pdf/layout/flow';

export interface PageFrame {
  readonly top: number;
  readonly height: number;
}

export interface LaidOutPage {
  readonly commands: readonly DrawCommand[];
}

interface PlacedUnit {
  readonly unit: FlowUnit;
  readonly y: number;
}

interface FrameExtent {
  readonly frame: ContainerFrame;
  readonly depth: number;
  readonly top: number;
  readonly bottom: number;
}

const keepChainHeight = (units: readonly FlowUnit[], start: number): number => {
  let height = 0;
  let index = start;
  while (index < units.length && units[index]?.keepWithNext === true) {
    height += units[index]?.height ?? 0;
    index += 1;
  }
  let following = 0;
  while (
    index < units.length &&
    following < theme.pagination.keepWithNextLines
  ) {
    const unit = units[index];
    height += unit?.height ?? 0;
    if (unit?.kind === 'content') {
      following += 1;
    }
    index += 1;
  }
  return height;
};

const frameExtents = (
  placed: readonly PlacedUnit[],
): readonly FrameExtent[] => {
  const extents = new Map<number, FrameExtent>();
  for (const { unit, y } of placed) {
    unit.containers.forEach((frame, depth) => {
      const existing = extents.get(frame.id);
      extents.set(frame.id, {
        frame,
        depth,
        top: existing?.top ?? y,
        bottom: y + unit.height,
      });
    });
  }
  return [...extents.values()].sort((a, b) => a.depth - b.depth);
};

const decoration = (extent: FrameExtent): DrawCommand => {
  const { frame, top, bottom } = extent;
  const box = { x: frame.x, y: top, width: frame.width, height: bottom - top };
  return frame.type === 'bar'
    ? { type: 'rect', ...box, fill: frame.color }
    : { type: 'rect', ...box, fill: frame.fill, stroke: frame.stroke };
};

const pageCommands = (placed: readonly PlacedUnit[]): LaidOutPage => ({
  commands: [
    ...frameExtents(placed).map(decoration),
    ...placed.flatMap(({ unit, y }) => translateCommands(unit.commands, 0, y)),
  ],
});

export const paginate = (
  units: readonly FlowUnit[],
  page: PageFrame,
): readonly LaidOutPage[] => {
  const pages: (readonly PlacedUnit[])[] = [];
  let current: PlacedUnit[] = [];
  let used = 0;
  const bottom = page.top + page.height;
  const place = (unit: FlowUnit): void => {
    current.push({ unit, y: page.top + used });
    used += unit.height;
  };
  const startPage = (): void => {
    pages.push(current);
    current = [];
    used = 0;
  };
  units.forEach((unit, index) => {
    const hasContent = current.length > 0;
    const needed = unit.keepWithNext
      ? Math.min(keepChainHeight(units, index), page.height)
      : unit.height;
    if (hasContent && page.top + used + needed > bottom) {
      startPage();
    }
    if (unit.kind === 'gap' && current.length === 0) {
      return;
    }
    if (
      current.length === 0 &&
      pages.length > 0 &&
      unit.repeatHeader !== undefined
    ) {
      place(unit.repeatHeader);
    }
    place(unit);
  });
  pages.push(current);
  return pages.map(pageCommands);
};
