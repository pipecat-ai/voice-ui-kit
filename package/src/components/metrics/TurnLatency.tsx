import { createTurnLatencyTracker, type TurnLatency } from "@/lib/turnLatency";
import { RTVIEvent } from "@pipecat-ai/client-js";
import { usePipecatClient } from "@pipecat-ai/client-react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

const Turns = createContext<TurnLatency[] | null>(null);

function useTurnLatency(enabled: boolean) {
  const client = usePipecatClient();
  const [turns, setTurns] = useState<TurnLatency[]>([]);

  useEffect(() => {
    if (!enabled || !client) return;
    const tracker = createTurnLatencyTracker(setTurns);
    client.on(RTVIEvent.Connected, tracker.reset);
    client.on(RTVIEvent.Disconnected, tracker.reset);
    client.on(RTVIEvent.UserStartedSpeaking, tracker.userStarted);
    client.on(RTVIEvent.UserStoppedSpeaking, tracker.userStopped);
    client.on(RTVIEvent.Metrics, tracker.metrics);
    client.on(RTVIEvent.BotStartedSpeaking, tracker.botStarted);
    return () => {
      client.off(RTVIEvent.Connected, tracker.reset);
      client.off(RTVIEvent.Disconnected, tracker.reset);
      client.off(RTVIEvent.UserStartedSpeaking, tracker.userStarted);
      client.off(RTVIEvent.UserStoppedSpeaking, tracker.userStopped);
      client.off(RTVIEvent.Metrics, tracker.metrics);
      client.off(RTVIEvent.BotStartedSpeaking, tracker.botStarted);
      tracker.reset();
    };
  }, [client, enabled]);

  return turns;
}

// Console keeps both responsive layouts mounted. Subscribe once per Console.
export function TurnLatencyProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const turns = useTurnLatency(enabled);
  return <Turns.Provider value={turns}>{children}</Turns.Provider>;
}

export function TurnLatencyDetails() {
  const shared = useContext(Turns);
  const local = useTurnLatency(shared === null);
  return <TurnLatencyHistory turns={shared ?? local} />;
}

export function TurnLatencyHistory({ turns }: { turns: TurnLatency[] }) {
  if (!turns.length) return null;

  return (
    <details className="max-h-[40%] shrink-0 overflow-y-auto border-b px-4 py-2 text-xs tabular-nums">
      <summary className="cursor-pointer font-medium">
        Last voice reply · {turns[0].elapsedMs} ms
      </summary>
      <ol className="space-y-2 pt-2">
        {turns.map(({ turn, elapsedMs, samples }) => (
          <li key={turn}>
            <div>
              Turn {turn} · {elapsedMs} ms
            </div>
            <div className="text-muted-foreground wrap-anywhere">
              {samples.length
                ? samples
                    .map(({ processor, ms }) => `${processor} TTFB ${ms} ms`)
                    .join(" · ")
                : "No processor timings received"}
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}
