import { DeviceDropDown } from "@/components/elements/DeviceDropDown";
import { DeviceSelect } from "@/components/elements/DeviceSelect";
import type { DeviceStatus } from "@pipecat-ai/client-js";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

const mic = { deviceId: "input-1", label: "USB microphone" };
const enableMic = vi.fn();
let retry: (() => void) | undefined;
let status: DeviceStatus;
vi.mock("@pipecat-ai/client-react", () => ({
  usePipecatClient: () => ({ enableMic }),
  useMediaState: () => ({ mic: status, cam: { state: "initializing" } }),
  usePipecatClientMediaDevices: () => ({
    availableMics: [mic],
    selectedMic: mic,
  }),
}));

// Render the menus in place so the node test can inspect their contents.
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: "div",
  DropdownMenuTrigger: ({ children }: React.PropsWithChildren) => children,
  DropdownMenuContent: "div",
  DropdownMenuItem: ({
    onSelect,
    children,
  }: React.PropsWithChildren<{ onSelect: () => void }>) => {
    retry = onSelect;
    return children;
  },
  DropdownMenuLabel: "span",
  DropdownMenuSeparator: "hr",
  DropdownMenuCheckboxItem: "div",
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    onClick,
    ...props
  }: React.PropsWithChildren<{ onClick: () => void; disabled?: boolean }>) => {
    retry = onClick;
    return h("button", { disabled: props.disabled }, props.children);
  },
}));
vi.mock("@/components/ui/select", () => ({
  Select: "div",
  SelectTrigger: "button",
  SelectContent: "div",
  SelectValue: "span",
  SelectItem: "div",
  SelectGuide: "span",
}));

const select = () => renderToStaticMarkup(h(DeviceSelect));
const dropdown = () =>
  renderToStaticMarkup(
    h(DeviceDropDown, { children: h("button", {}, "Inputs") }),
  );

beforeEach(() => {
  enableMic.mockReset();
  retry = undefined;
});

for (const render of [select, dropdown]) {
  it(`${render.name} shows only pending work and never prompts on render`, () => {
    status = { state: "initializing" };
    const html = render();
    expect(html).toContain("Requesting microphone access");
    expect(html).not.toContain(mic.label);
    expect(html).not.toContain("Enable microphone");
    expect(enableMic).not.toHaveBeenCalled();
  });

  it(`${render.name} replaces stale devices until permission is restored`, () => {
    status = { state: "error", reason: "blocked" };
    const html = render();
    expect(html).toContain("Microphone blocked");
    expect(html).toContain("site settings");
    expect(html).toContain("Enable microphone");
    expect(html).not.toContain(mic.label);
    expect(enableMic).not.toHaveBeenCalled();
    retry?.();
    expect(enableMic).toHaveBeenCalledExactlyOnceWith(true);
    expect(render()).toContain("Microphone blocked");
    status = { state: "granted" };
    expect(render()).toContain(mic.label);
    expect(render()).not.toContain("Enable microphone");
  });

  it(`${render.name} ignores idle devices, camera state and unrelated errors`, () => {
    status = { state: "uninitialized" };
    expect(render()).toContain(mic.label);
    status = { state: "error", reason: "already-in-use" };
    expect(render()).toContain(mic.label);
  });
}

it("respects both ways to disable the select", () => {
  status = { state: "error", reason: "blocked" };
  for (const props of [
    { disabled: true },
    { selectProps: { disabled: true } },
  ]) {
    expect(renderToStaticMarkup(h(DeviceSelect, props))).toMatch(
      /<button[^>]+disabled/,
    );
  }
});

it("uses the app's permission flow instead of enabling the mic directly", () => {
  status = { state: "error", reason: "blocked" };
  const onRetryMicrophone = vi.fn();
  renderToStaticMarkup(h(DeviceSelect, { onRetryMicrophone }));
  expect(onRetryMicrophone).not.toHaveBeenCalled();
  retry?.();
  expect(onRetryMicrophone).toHaveBeenCalledOnce();
  expect(enableMic).not.toHaveBeenCalled();
});
