import type { PipecatMetricsData } from "@pipecat-ai/client-js";

export interface TurnLatency {
  turn: number;
  elapsedMs: number;
  samples: { processor: string; ms: number }[];
}

// RTVI metrics have no turn ID. Keep only what arrived between the two
// speaking events, independently of both transcript order and wall time.
export function createTurnLatencyTracker(
  publish: (turns: TurnLatency[]) => void,
  now = () => performance.now(),
) {
  let start: number | undefined;
  let turns: TurnLatency[] = [];
  const samples = new Map<string, number>();

  function userStarted() {
    start = undefined;
    samples.clear();
  }

  return {
    userStarted,
    userStopped() {
      start ??= now();
    },
    metrics(data: PipecatMetricsData) {
      if (start === undefined || !Array.isArray(data?.ttfb)) return;
      for (const sample of data.ttfb) {
        if (!sample || typeof sample.processor !== "string") continue;
        const { processor, value } = sample;
        const ms = Math.round(value * 1000);
        if (
          processor.trim() &&
          Number.isFinite(value) &&
          value >= 0 &&
          Number.isFinite(ms) &&
          !samples.has(processor)
        ) {
          samples.set(processor, ms);
        }
      }
    },
    botStarted() {
      if (start === undefined) return;
      const turn = {
        turn: (turns[0]?.turn ?? 0) + 1,
        elapsedMs: Math.round(now() - start),
        samples: Array.from(samples, ([processor, ms]) => ({ processor, ms })),
      };
      userStarted();
      turns = [turn, ...turns].slice(0, 5);
      publish(turns);
    },
    reset() {
      userStarted();
      turns = [];
      publish(turns);
    },
  };
}
