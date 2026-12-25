export type Cols = number[][];
const W = 7;
const H = 6;
const ORDER = [3, 2, 4, 1, 5, 0, 6];
const WIN = 1000000;

// Every line of four on the board, as cell indexes (column * 6 + row).
const WINDOWS: number[][] = [];
for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) {
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const ec = c + dc * 3, er = r + dr * 3;
    if (ec < 0 || ec >= W || er < 0 || er >= H) continue;
    WINDOWS.push([0, 1, 2, 3].map((i) => (c + dc * i) * H + r + dr * i));
  }
}
const LINE = [0, 1, 8, 60, 0];

type Grid = { cells: Int8Array; heights: Int8Array };

function grid(cols: Cols): Grid {
  const cells = new Int8Array(W * H);
  const heights = new Int8Array(W);
  cols.forEach((col, c) => { col.forEach((p, r) => { cells[c * H + r] = p; }); heights[c] = col.length; });
  return { cells, heights };
}

function fours(cells: Int8Array, c: number, r: number, p: number) {
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    let n = 1;
    for (const s of [-1, 1]) for (let i = 1; i < 4; i++) {
      const x = c + dc * i * s, y = r + dr * i * s;
      if (x < 0 || x >= W || y < 0 || y >= H || cells[x * H + y] !== p) break;
      n++;
    }
    if (n >= 4) return true;
  }
  return false;
}

/** Positive is good for player p. */
function evaluate(cells: Int8Array, p: number) {
  let score = 0;
  for (const w of WINDOWS) {
    let mine = 0, theirs = 0;
    for (const i of w) {
      const v = cells[i];
      if (v === p) mine++;
      else if (v) theirs++;
    }
    if (!theirs) score += LINE[mine];
    else if (!mine) score -= LINE[theirs] * 1.15;
  }
  for (let r = 0; r < H; r++) {
    const v = cells[3 * H + r];
    if (v) score += v === p ? 4 : -4;
  }
  return score;
}

type Search = { nodes: number; deadline: number; stopped: boolean };

function negamax(g: Grid, depth: number, alpha: number, beta: number, p: number, s: Search): number {
  s.nodes++;
  if ((s.nodes & 2047) === 0 && performance.now() > s.deadline) s.stopped = true;
  if (s.stopped) return 0;
  let any = false;
  for (const c of ORDER) {
    const r = g.heights[c];
    if (r >= H) continue;
    any = true;
    g.cells[c * H + r] = p;
    const won = fours(g.cells, c, r, p);
    g.cells[c * H + r] = 0;
    if (won) return WIN + depth;
  }
  if (!any) return 0;
  if (depth === 0) return evaluate(g.cells, p);
  let best = -Infinity;
  for (const c of ORDER) {
    const r = g.heights[c];
    if (r >= H) continue;
    g.cells[c * H + r] = p;
    g.heights[c]++;
    const score = -negamax(g, depth - 1, -beta, -alpha, 3 - p, s);
    g.heights[c]--;
    g.cells[c * H + r] = 0;
    if (s.stopped) return 0;
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export type Choice = { col: number; depth: number; nodes: number; ms: number };

/**
 * The best column for player p (2 is the computer). Iterative deepening: each finished depth gives a
 * move; the search stops at maxDepth or when the time budget runs out, keeping the last finished depth.
 */
export function bestMove(cols: Cols, maxDepth: number, budgetMs = Infinity, p = 2): Choice {
  const started = performance.now();
  const g = grid(cols);
  const legal = ORDER.filter((c) => g.heights[c] < H);
  if (!legal.length) return { col: -1, depth: 0, nodes: 0, ms: 0 };
  for (const c of legal) {
    g.cells[c * H + g.heights[c]] = p;
    const won = fours(g.cells, c, g.heights[c], p);
    g.cells[c * H + g.heights[c]] = 0;
    if (won) return { col: c, depth: 1, nodes: legal.length, ms: performance.now() - started };
  }
  const s: Search = { nodes: 0, deadline: started + budgetMs, stopped: false };
  let order = legal;
  let choice = legal[0];
  let reached = 0;
  for (let depth = 1; depth <= maxDepth; depth++) {
    let best = -Infinity, pick = order[0];
    let alpha = -Infinity;
    const scores = new Map<number, number>();
    for (const c of order) {
      const r = g.heights[c];
      g.cells[c * H + r] = p;
      g.heights[c]++;
      const score = -negamax(g, depth - 1, -Infinity, -alpha, 3 - p, s);
      g.heights[c]--;
      g.cells[c * H + r] = 0;
      if (s.stopped) break;
      scores.set(c, score);
      if (score > best) { best = score; pick = c; }
      if (best > alpha) alpha = best;
    }
    if (s.stopped && depth > 1) break;
    choice = pick;
    reached = depth;
    order = [...order].sort((a, b) => (scores.get(b) ?? -Infinity) - (scores.get(a) ?? -Infinity));
    if (best >= WIN || depth >= 42) break;
  }
  return { col: choice, depth: reached, nodes: s.nodes, ms: performance.now() - started };
}

/** Easy slips, Medium reads five moves, Hard deepens until about 450 ms (at least depth 8 on a phone). */
export const LEVEL_SEARCH = [
  { depth: 2, budget: Infinity, slip: 0.4 },
  { depth: 5, budget: Infinity, slip: 0 },
  { depth: 20, budget: 450, slip: 0 },
];

export function rivalMove(cols: Cols, depth: number, budgetMs = Infinity) {
  return bestMove(cols, depth, budgetMs).col;
}

export function levelMove(cols: Cols, level: number, random = Math.random) {
  const setting = LEVEL_SEARCH[level] ?? LEVEL_SEARCH[1];
  const open = cols.flatMap((col, c) => col.length < H ? [c] : []);
  const choice = bestMove(cols, setting.depth, setting.budget);
  if (setting.slip && random() < setting.slip && choice.depth > 1) return open[Math.floor(random() * open.length)];
  return choice.col;
}
