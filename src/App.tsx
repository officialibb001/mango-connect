import { useEffect, useRef, useState } from "react";
import { declareGame, moved, probe, round } from "./game/probe";
import { buzz, sound } from "./play/fx";
import { Chrome, useSession } from "./play/chrome";
import { Board, fresh, song, type State } from "./play/engine";
import { GAME_ID } from "./play/identity";

declareGame({ style: "turns", controls: ["buttons"] });

export default function App() {
  const session = useSession(song);
  const latest = useRef<State | null>(null);
  const [state, setState] = useState<State | null>(null);

  function start() {
    const next = fresh();
    latest.current = next;
    setState(next);
    round(true);
    probe(0);
    session.start();
  }

  function finish(score: number, note: string) {
    round(false);
    session.finish(score, note);
  }

  function update(next: State, input = true) {
    if (session.active.current !== "playing" || !latest.current || latest.current === next) return;
    const gained = next.score - latest.current.score;
    // Small gains (a first look at a card, a letter in place) only tick; real points ring the coin.
    if (input) {
      moved();
      if (gained >= 5) { sound.coin(); buzz(15); } else sound.tap();
    } else if (gained >= 5) sound.coin();
    latest.current = next;
    setState(next);
    probe(next.score);
    if (next.over) finish(next.score, next.over);
  }

  function abandon() {
    if (!latest.current) return;
    finish(latest.current.score, GAME_ID === "chess" ? "You resigned the game." : "Session ended.");
  }

  useEffect(() => () => round(false), []);

  return <Chrome session={session} start={start} score={state?.score ?? 0} status={state?.detail ?? ""} abandon={abandon}>
    {state && <Board state={state} update={update} level={session.level} />}
  </Chrome>;
}
