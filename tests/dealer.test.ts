import { describe, expect, it } from 'vitest';
import { type Board, cellIndex, createBoard, fitsAnywhere } from '../src/core/board';
import { dealPieces, fillRatio, pieceOutlook, smartWeights } from '../src/core/dealer';
import { getPiece, PIECES } from '../src/core/pieces';
import { createRng } from '../src/core/rng';

function boardWithFreeCells(free: [number, number][]): Board {
  const freeIndexes = free.map(([row, col]) => cellIndex(row, col));
  return createBoard().map((_, i) => (freeIndexes.includes(i) ? 0 : 1));
}

/** A crowded board where only small pieces still fit somewhere. */
function crowdedBoard(seed: number): Board {
  const rng = createRng(seed);
  return createBoard().map(() => (rng.next() < 0.78 ? 1 : 0));
}

describe('fillRatio', () => {
  it('is the share of filled cells', () => {
    expect(fillRatio(createBoard())).toBe(0);
    expect(fillRatio(boardWithFreeCells([]))).toBe(1);
    expect(fillRatio(boardWithFreeCells([[0, 0]]))).toBeCloseTo(63 / 64);
  });
});

describe('pieceOutlook', () => {
  it('sees that a piece fits on an empty board without finishing a line', () => {
    expect(pieceOutlook(createBoard(), getPiece('square2-0'))).toEqual({
      fits: true,
      completesLine: false,
    });
  });

  it('sees a piece that can finish a row', () => {
    const board = createBoard().map((_, i) => (i < 8 && i !== 3 ? 1 : 0));
    expect(pieceOutlook(board, getPiece('single-0')).completesLine).toBe(true);
  });

  it('sees a piece that can finish a column', () => {
    const board = createBoard().map((_, i) => (i % 8 === 6 && i !== cellIndex(5, 6) ? 1 : 0));
    expect(pieceOutlook(board, getPiece('single-0')).completesLine).toBe(true);
  });

  it('knows when a piece does not fit at all', () => {
    expect(pieceOutlook(boardWithFreeCells([[0, 0]]), getPiece('line2-0'))).toEqual({
      fits: false,
      completesLine: false,
    });
  });
});

describe('smartWeights', () => {
  it('keeps the normal weights on an empty board', () => {
    const weights = smartWeights(createBoard());
    weights.forEach((item, i) => expect(item.weight).toBeCloseTo(PIECES[i]?.weight ?? 0));
  });

  it('favours pieces that fit on a crowded board', () => {
    const board = crowdedBoard(3);
    const weights = smartWeights(board);
    const fitting = weights.filter((item) => item.fits);
    const notFitting = weights.filter((item) => !item.fits);
    expect(fitting.length).toBeGreaterThan(0);
    expect(notFitting.length).toBeGreaterThan(0);
    for (const item of fitting) {
      expect(item.weight).toBeGreaterThanOrEqual(item.piece.weight);
    }
    for (const item of notFitting) {
      expect(item.weight).toBeLessThan(item.piece.weight);
    }
  });
});

describe('dealPieces', () => {
  it('deals the same pieces for the same state of the generator and board', () => {
    const board = crowdedBoard(1);
    expect(dealPieces(createRng(5), board, 3, true)).toEqual(
      dealPieces(createRng(5), board, 3, true),
    );
  });

  it('ignores the board when not smart', () => {
    const empty = dealPieces(createRng(9), createBoard(), 3, false);
    const crowded = dealPieces(createRng(9), crowdedBoard(2), 3, false);
    expect(crowded).toEqual(empty);
  });

  it('always deals at least one piece that fits when one could', () => {
    for (let seed = 0; seed < 300; seed++) {
      const board = crowdedBoard(seed);
      if (!PIECES.some((piece) => fitsAnywhere(board, piece))) {
        continue;
      }
      const pieces = dealPieces(createRng(seed * 7 + 1), board, 3, true);
      expect(pieces.some((piece) => fitsAnywhere(board, piece))).toBe(true);
    }
  });

  it('only hands out a single when nothing else fits in one free cell', () => {
    const board = boardWithFreeCells([[4, 4]]);
    for (let seed = 0; seed < 50; seed++) {
      const pieces = dealPieces(createRng(seed), board, 3, true);
      expect(pieces.map((piece) => piece.id)).toContain('single-0');
    }
  });

  it('deals fitting pieces more often than plain dealing on a crowded board', () => {
    let smartFits = 0;
    let plainFits = 0;
    for (let seed = 0; seed < 200; seed++) {
      const board = crowdedBoard(seed + 1000);
      smartFits += dealPieces(createRng(seed), board, 3, true).filter((piece) =>
        fitsAnywhere(board, piece),
      ).length;
      plainFits += dealPieces(createRng(seed), board, 3, false).filter((piece) =>
        fitsAnywhere(board, piece),
      ).length;
    }
    expect(smartFits).toBeGreaterThan(plainFits * 1.2);
  });
});
