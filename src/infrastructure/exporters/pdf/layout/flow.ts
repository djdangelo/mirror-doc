import type { HexColor } from '@shared/theme/tokens';
import {
  type DrawCommand,
  type Stroke,
  translateCommands,
} from '@infrastructure/exporters/pdf/layout/draw-commands';

export type ContainerFrame =
  | {
      readonly type: 'bar';
      readonly id: number;
      readonly x: number;
      readonly width: number;
      readonly color: HexColor;
    }
  | {
      readonly type: 'box';
      readonly id: number;
      readonly x: number;
      readonly width: number;
      readonly fill: HexColor;
      readonly stroke: Stroke;
    };

export interface FlowUnit {
  readonly kind: 'content' | 'gap';
  readonly height: number;
  readonly commands: readonly DrawCommand[];
  readonly containers: readonly ContainerFrame[];
  readonly keepWithNext: boolean;
  readonly baseline?: number;
  readonly repeatHeader?: FlowUnit;
}

export const gapUnit = (
  height: number,
  containers: readonly ContainerFrame[],
): readonly FlowUnit[] =>
  height > 0
    ? [
        {
          kind: 'gap',
          height,
          commands: [],
          containers,
          keepWithNext: false,
        },
      ]
    : [];

export const withCommands = (
  unit: FlowUnit,
  commands: readonly DrawCommand[],
): FlowUnit => ({ ...unit, commands: [...unit.commands, ...commands] });

const padTop = (unit: FlowUnit, padding: number): FlowUnit => ({
  ...unit,
  height: unit.height + padding,
  commands: translateCommands(unit.commands, 0, padding),
  ...(unit.baseline === undefined ? {} : { baseline: unit.baseline + padding }),
});

const padBottom = (unit: FlowUnit, padding: number): FlowUnit => ({
  ...unit,
  height: unit.height + padding,
});

export const padUnits = (
  units: readonly FlowUnit[],
  top: number,
  bottom: number,
): readonly FlowUnit[] =>
  units.map((unit, index) => {
    const padded = index === 0 ? padTop(unit, top) : unit;
    return index === units.length - 1 ? padBottom(padded, bottom) : padded;
  });

export class IdSequence {
  private last = 0;

  next(): number {
    this.last += 1;
    return this.last;
  }
}
