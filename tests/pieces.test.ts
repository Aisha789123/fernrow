import { describe, expect, it } from 'vitest';
import {
  type Cell,
  getPiece,
  mirror,
  normalize,
  pieceSize,
  PIECES,
  rotate,
  rotations,
} from '../src/core/pieces';

function shapeKey(cells: readonly Cell[]): string {
  return JSON.stringify(normalize(cells));
}

function countByName(name: string): number {
  return PIECES.filter((piece) => piece.id.startsWith(`${name}-`)).length;
}

describe('normalize', () => {
  it('moves the shape to the top-left corner and sorts cells', () => {
    expect(
      normalize([
        [3, 5],
        [2, 4],
      ]),
    ).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });
});

describe('rotate', () => {
  it('turns a horizontal line upright', () => {
    expect(
      rotate([
        [0, 0],
        [0, 1],
        [0, 2],
      ]),
    ).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
    ]);
  });

  it('turns a corner a quarter clockwise', () => {
    const corner: Cell[] = [
      [0, 0],
      [1, 0],
      [1, 1],
    ];
    expect(rotate(corner)).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
    ]);
  });

  it('returns to the start after four turns', () => {
    const shape: Cell[] = [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ];
    expect(rotate(rotate(rotate(rotate(shape))))).toEqual(normalize(shape));
  });
});

describe('mirror', () => {
  it('flips a shape left to right', () => {
    expect(
      mirror([
        [0, 0],
        [1, 0],
        [1, 1],
      ]),
    ).toEqual([
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
  });
});

describe('rotations', () => {
  it('returns the requested number of orientations', () => {
    const result = rotations(
      [
        [0, 0],
        [0, 1],
      ],
      2,
    );
    expect(result).toEqual([
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 0],
        [1, 0],
      ],
    ]);
  });
});

describe('pieceSize', () => {
  it('measures rows and columns', () => {
    expect(pieceSize(getPiece('line5-0'))).toEqual({ rows: 1, cols: 5 });
    expect(pieceSize(getPiece('line5-1'))).toEqual({ rows: 5, cols: 1 });
    expect(pieceSize(getPiece('corner5-0'))).toEqual({ rows: 3, cols: 3 });
  });
});

describe('PIECES', () => {
  it('has the number of orientations from the plan', () => {
    expect(countByName('single')).toBe(1);
    expect(countByName('line2')).toBe(2);
    expect(countByName('line3')).toBe(2);
    expect(countByName('line4')).toBe(2);
    expect(countByName('line5')).toBe(2);
    expect(countByName('square2')).toBe(1);
    expect(countByName('square3')).toBe(1);
    expect(countByName('corner3')).toBe(4);
    expect(countByName('l') + countByName('j')).toBe(8);
    expect(countByName('t')).toBe(4);
    expect(countByName('s') + countByName('z')).toBe(4);
    expect(countByName('corner5')).toBe(4);
    expect(PIECES).toHaveLength(35);
  });

  it('has no two pieces with the same shape', () => {
    const keys = PIECES.map((piece) => shapeKey(piece.cells));
    expect(new Set(keys).size).toBe(PIECES.length);
  });

  it('has unique ids', () => {
    expect(new Set(PIECES.map((piece) => piece.id)).size).toBe(PIECES.length);
  });

  it('stores every shape normalized', () => {
    for (const piece of PIECES) {
      expect(piece.cells).toEqual(normalize(piece.cells));
    }
  });

  it('uses the weights from the plan', () => {
    expect(getPiece('single-0').weight).toBe(2);
    expect(getPiece('line2-1').weight).toBe(3);
    expect(getPiece('line3-0').weight).toBe(3);
    expect(getPiece('line4-0').weight).toBe(2);
    expect(getPiece('line5-0').weight).toBe(1);
    expect(getPiece('square2-0').weight).toBe(3);
    expect(getPiece('square3-0').weight).toBe(1);
    expect(getPiece('corner3-2').weight).toBe(2);
    expect(getPiece('j-3').weight).toBe(1);
    expect(getPiece('corner5-1').weight).toBe(1);
  });

  it('has the right number of cells per shape', () => {
    expect(getPiece('square3-0').cells).toHaveLength(9);
    expect(getPiece('t-0').cells).toHaveLength(4);
    expect(getPiece('s-1').cells).toHaveLength(4);
    expect(getPiece('corner5-3').cells).toHaveLength(5);
  });
});

describe('getPiece', () => {
  it('throws for an unknown id', () => {
    expect(() => getPiece('nope')).toThrow();
  });
});
