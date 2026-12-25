import { useEffect, useState } from "react";
import { buzz, sound, type Song } from "./fx";
import { SUBJECT } from "./identity";
import { levelMove } from "./ai";

export const song: Song = {
  bpm: 92, root: 50, scale: [0, 3, 5, 7, 10],
  bass: [0, null, null, null, 0, null, 2, null, 3, null, null, null, 2, null, 1, null],
  lead: [null, null, null, null, 7, null, null, 6, null, null, 5, null, null, null, null, null, null, null, null, null, 6, null, 7, null, 9, null, null, 7, null, null, null, null],
  drums: "k---h---s---h-h-", bassWave: "sine", leadWave: "triangle", volume: 0.8,
};

type Counter = 0 | 1 | 2;
type Slots = Counter[][];
const rays = [[1, 0], [0, 1], [1, 1], [1, -1]];
const startBoard = (): Slots => Array.from({ length: 7 }, () => []);
const safe = (x: number, y: number) => x >= 0 && x < 7 && y >= 0 && y < 6;
const WIN_POINTS = [40, 60, 90];

function four(b: Slots, col: number) {
  const row = b[col].length - 1;
  const player = b[col][row];
  for (const [dx, dy] of rays) {
    const group = [[col, row]];
    for (const sign of [-1, 1]) for (let i = 1; i < 4; i++) {
      const x = col + dx * i * sign, y = row + dy * i * sign;
      if (!safe(x, y) || b[x][y] !== player) break;
      group.push([x, y]);
    }
    if (group.length >= 4) return group.map(([x, y]) => x + ":" + y);
  }
  return [];
}

export function fresh() {
  return { board: startBoard(), seat: 1, wins: 0, losses: 0, score: 0, detail: "Your turn · gold counters",
    winner: 0, line: [] as string[], over: "", last: null as null | [number, number], turn: 1 as 1 | 2 };
}
export type State = ReturnType<typeof fresh>;
type Update = (next: State, input?: boolean) => void;

function place(state: State, col: number, player: 1 | 2, level: number): State {
  if (col < 0 || state.board[col].length === 6 || state.winner || state.turn !== player) return state;
  const board = state.board.map((c, i) => i === col ? [...c, player] : c);
  const line = four(board, col);
  const winner = line.length ? player : board.every((c) => c.length === 6) ? 3 : 0;
  const row = board[col].length - 1;
  const points = player === 1 ? 1 + Number(row > 0 && board[col][row - 1] === 1) : 0;
  const score = state.score + points + (winner === 1 ? WIN_POINTS[level] ?? 60 : winner === 3 ? 15 : 0);
  const wins = state.wins + Number(winner === 1);
  const losses = state.losses + Number(winner === 2);
  const detail = winner === 1 ? "Four in a row! You take board " + state.seat + "."
    : winner === 2 ? SUBJECT + " takes board " + state.seat + "."
    : winner === 3 ? "The board is full. Draw."
    : player === 1 ? SUBJECT + " is thinking…" : "Your turn · gold counters";
  return { ...state, board, line, winner, wins, losses, score, detail, last: [col, player], turn: player === 1 ? 2 : 1,
    over: winner && state.seat === 3 ? wins + " of 3 boards won." : "" };
}

function nextBoard(state: State): State {
  // The rival opens the second board, so every set has both openings.
  const rivalOpens = state.seat === 1;
  return { ...fresh(), seat: state.seat + 1, score: state.score, wins: state.wins, losses: state.losses,
    turn: rivalOpens ? 2 : 1, detail: rivalOpens ? SUBJECT + " opens this board…" : "Your turn · gold counters" };
}

export function Board({ state, update, level }: { state: State; update: Update; level: number }) {
  const waiting = !state.winner && state.turn === 2;
  const [hover, setHover] = useState(-1);
  const play = (col: number) => { if (!waiting && !state.winner) update(place(state, col, 1, level)); };

  useEffect(() => {
    if (state.last) {
      sound.thud();
      buzz(10);
    }
    if (state.winner === 1) { sound.win(); buzz([20, 40, 20]); }
    if (state.winner === 2) sound.error();
  }, [state.last, state.winner]);

  useEffect(() => {
    if (!waiting) return;
    // A short pause so the move reads as a reply, then the search (a few hundred milliseconds at most).
    const timer = setTimeout(() => update(place(state, levelMove(state.board, level), 2, level), false), 420);
    return () => clearTimeout(timer);
  }, [state, waiting, update, level]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!event.altKey && !event.ctrlKey && !event.metaKey && /^[1-7]$/.test(event.key)) play(Number(event.key) - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const dropRow = (x: number) => state.board[x].length;
  return <div className="veranda board-shell" data-game-area>
    <div className="seats" aria-hidden>
      <div className="seat" data-turn={!state.winner && state.turn === 1}><i className="disc" data-disc="1" /> You <b>{state.wins}</b></div>
      <div className="round">Board {state.seat}<small>of 3</small></div>
      <div className="seat rival" data-turn={waiting}><b>{state.losses}</b> {SUBJECT} <i className="disc" data-disc="2" />{waiting && <span className="dots"><i /><i /><i /></span>}</div>
    </div>
    <h2 className="sr-only">Board {state.seat} of 3</h2>
    <p className="board-info" aria-live="polite" data-tone={state.winner === 1 ? "win" : state.winner === 2 ? "loss" : ""}>{state.detail}</p>
    <div className="frame">
      <div className="counter-grid" aria-label="Counter columns" onPointerLeave={() => setHover(-1)}>
        {state.board.map((column, x) => <button type="button" className="counter-column" key={x}
          aria-label={"Column " + (x + 1) + ", " + (6 - column.length) + " spaces"}
          data-hover={hover === x && !waiting && !state.winner && column.length < 6}
          onPointerEnter={() => setHover(x)} onFocus={() => setHover(x)} onBlur={() => setHover(-1)}
          disabled={Boolean(state.winner || waiting || column.length === 6)} onClick={() => play(x)}>
          <span className="ghost" aria-hidden />
          {Array.from({ length: 6 }, (_, i) => {
            const y = 5 - i, n = column[y] ?? 0;
            const fresh = state.last?.[0] === x && y === column.length - 1;
            return <i key={y} aria-hidden data-owner={n} data-win={state.line.includes(x + ":" + y)} data-new={fresh}
              data-landing={hover === x && y === dropRow(x) && !waiting && !state.winner}
              style={{ ["--fall" as string]: 6 - y }} />;
          })}
        </button>)}
      </div>
    </div>
    {!!state.winner && !state.over && <button type="button" className="board-action" onClick={() => update(nextBoard(state))}>Next board</button>}
  </div>;
}
