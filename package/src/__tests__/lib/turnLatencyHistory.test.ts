import { TurnLatencyHistory } from "@/components/metrics/TurnLatency";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("@pipecat-ai/client-js", () => ({ RTVIEvent: {} }));
vi.mock("@pipecat-ai/client-react", () => ({
  usePipecatClient: () => undefined,
}));

it("leaves the conversation unchanged until a reply is measured", () => {
  expect(
    renderToStaticMarkup(createElement(TurnLatencyHistory, { turns: [] })),
  ).toBe("");
});

it("shows the latest gap separately from optional processor samples", () => {
  const html = renderToStaticMarkup(
    createElement(TurnLatencyHistory, {
      turns: [
        { turn: 2, elapsedMs: 530, samples: [{ processor: "LLM", ms: 195 }] },
        { turn: 1, elapsedMs: 340, samples: [] },
      ],
    }),
  );
  expect(html).toContain("Last voice reply · 530 ms");
  expect(html).toContain("LLM TTFB 195 ms");
  expect(html).toContain("No processor timings received");
  expect(html.indexOf("Turn 2")).toBeLessThan(html.indexOf("Turn 1"));
});
