import { describe, expect, it } from 'vitest';
import type { DrawCommand } from '../../../../src/infrastructure/exporters/pdf/layout/draw-commands';
import type {
  ContainerFrame,
  FlowUnit,
} from '../../../../src/infrastructure/exporters/pdf/layout/flow';
import { paginate } from '../../../../src/infrastructure/exporters/pdf/layout/paginator';

const page = { top: 10, height: 100 };

// Cada unidad dibuja un texto con su nombre, para ver en qué página y a qué altura cae.
const unit = (
  name: string,
  height: number,
  overrides: Partial<FlowUnit> = {},
): FlowUnit => ({
  kind: 'content',
  height,
  commands: [
    {
      type: 'text',
      x: 0,
      y: 0,
      text: name,
      font: { role: 'body', face: 'regular' },
      sizePt: 10,
      color: '#000000',
    },
  ],
  containers: [],
  keepWithNext: false,
  ...overrides,
});

const gap = (height: number): FlowUnit => ({
  ...unit('gap', height),
  kind: 'gap',
  commands: [],
});

const placed = (commands: readonly DrawCommand[]): string[] =>
  commands.flatMap((command) =>
    command.type === 'text' ? [`${command.text}@${String(command.y)}`] : [],
  );

describe('paginate', () => {
  it('stacks units and moves to a new page when they do not fit', () => {
    const pages = paginate([unit('a', 60), unit('b', 30), unit('c', 20)], page);

    expect(pages.map((p) => placed(p.commands))).toEqual([
      ['a@10', 'b@70'],
      ['c@10'],
    ]);
  });

  it('drops gaps at the top of a page', () => {
    const pages = paginate([unit('a', 95), gap(10), unit('b', 10)], page);

    expect(placed(pages[1]?.commands ?? [])).toEqual(['b@10']);
  });

  it('moves a heading to the next page with the lines that follow it', () => {
    const pages = paginate(
      [
        unit('a', 50),
        unit('h', 20, { keepWithNext: true }),
        unit('p1', 20),
        unit('p2', 20),
      ],
      page,
    );

    expect(pages.map((p) => placed(p.commands))).toEqual([
      ['a@10'],
      ['h@10', 'p1@30', 'p2@50'],
    ]);
  });

  it('repeats the table header on pages that start with one of its rows', () => {
    const header = unit('header', 20, { keepWithNext: true });
    const rows = ['r1', 'r2', 'r3', 'r4', 'r5'].map((name) =>
      unit(name, 25, { repeatHeader: header }),
    );

    const pages = paginate([header, ...rows], page);

    expect(pages.map((p) => placed(p.commands))).toEqual([
      ['header@10', 'r1@30', 'r2@55', 'r3@80'],
      ['header@10', 'r4@30', 'r5@55'],
    ]);
  });

  it('draws each container behind its units, split at page breaks', () => {
    const box: ContainerFrame = {
      type: 'box',
      id: 1,
      x: 5,
      width: 50,
      fill: '#eeeeee',
      stroke: { color: '#cccccc', widthPt: 1 },
    };
    const bar: ContainerFrame = {
      type: 'bar',
      id: 2,
      x: 0,
      width: 3,
      color: '#999999',
    };
    const pages = paginate(
      [
        unit('a', 60, { containers: [bar] }),
        unit('b', 30, { containers: [bar, box] }),
        unit('c', 30, { containers: [bar, box] }),
      ],
      page,
    );

    const rects = pages.map((p) =>
      p.commands.flatMap((command) =>
        command.type === 'rect' ? [[command.x, command.y, command.height]] : [],
      ),
    );
    expect(rects).toEqual([
      [
        [0, 10, 90],
        [5, 70, 30],
      ],
      [
        [0, 10, 30],
        [5, 10, 30],
      ],
    ]);
    expect(pages[0]?.commands[0]?.type).toBe('rect');
  });

  it('always returns at least one page', () => {
    expect(paginate([], page)).toEqual([{ commands: [] }]);
  });
});
