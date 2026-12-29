import { createTurnLatencyTracker, type TurnLatency } from "@/lib/turnLatency";
import { describe, expect, it } from "vitest";

function setup() {
  let now = 100;
  let turns: TurnLatency[] = [];
  const tracker = createTurnLatencyTracker(
    (next) => {
      turns = next;
    },
    () => now,
  );
  return {
    ...tracker,
    advance: (ms: number) => {
      now += ms;
    },
    history: () => turns,
  };
}

describe("spoken turn latency", () => {
  it("ignores greetings and measures only the first reply after a stop", () => {
    const t = setup();
    t.botStarted();
    expect(t.history()).toEqual([]);
    t.userStopped();
    t.advance(30);
    t.userStopped();
    t.advance(500);
    t.botStarted();
    t.botStarted();
    expect(t.history()).toEqual([{ turn: 1, elapsedMs: 530, samples: [] }]);
  });

  it("keeps the first valid TTFB per processor inside the wait window", () => {
    const t = setup();
    t.metrics({ ttfb: [{ processor: "stt", value: 2 }] });
    t.userStopped();
    t.metrics({});
    t.metrics({
      ttfb: [
        { processor: "stt", value: -1 },
        { processor: "stt", value: 0.12 },
        { processor: "llm", value: NaN },
        { processor: "llm", value: 0.195 },
        { processor: "tts", value: Infinity },
      ],
    });
    t.metrics({
      ttfb: [
        { processor: "stt", value: 0.5 },
        { processor: "tts", value: 0.0824 },
        { processor: "cached", value: 0 },
      ],
    });
    t.advance(530);
    t.botStarted();
    t.metrics({ ttfb: [{ processor: "other", value: 0.3 }] });
    expect(t.history()).toEqual([
      {
        turn: 1,
        elapsedMs: 530,
        samples: [
          { processor: "stt", ms: 120 },
          { processor: "llm", ms: 195 },
          { processor: "tts", ms: 82 },
          { processor: "cached", ms: 0 },
        ],
      },
    ]);
  });

  it("drops pending measurements when the user resumes speaking", () => {
    const t = setup();
    t.userStopped();
    t.metrics({ ttfb: [{ processor: "llm", value: 0.2 }] });
    t.advance(250);
    t.userStarted();
    t.botStarted();
    expect(t.history()).toEqual([]);
    t.userStopped();
    t.advance(80);
    t.botStarted();
    expect(t.history()).toEqual([{ turn: 1, elapsedMs: 80, samples: [] }]);
  });

  it("keeps five replies, newest first, and resets on a session change", () => {
    const t = setup();
    for (let i = 1; i <= 6; i++) {
      t.userStopped();
      t.advance(i * 100);
      t.botStarted();
    }
    expect(t.history().map((item) => item.turn)).toEqual([6, 5, 4, 3, 2]);
    expect(t.history().map((item) => item.elapsedMs)).toEqual([
      600, 500, 400, 300, 200,
    ]);
    t.userStopped();
    t.reset();
    t.botStarted();
    expect(t.history()).toEqual([]);
    t.userStopped();
    t.advance(42);
    t.botStarted();
    expect(t.history()).toEqual([{ turn: 1, elapsedMs: 42, samples: [] }]);
  });
});
