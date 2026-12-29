import {
  useMediaState,
  usePipecatClient,
  usePipecatClientMediaDevices,
} from "@pipecat-ai/client-react";

export function useMicrophonePicker(onRetry?: () => void) {
  const client = usePipecatClient();
  const { mic } = useMediaState();
  const { availableMics, selectedMic, updateMic } =
    usePipecatClientMediaDevices();

  // Uninitialized also covers intentionally disabled inputs after initDevices.
  const pending = mic.state === "initializing";
  const blocked = mic.state === "error" && mic.reason === "blocked";
  const message = pending
    ? "Requesting microphone access…"
    : blocked
      ? "Microphone blocked. Allow it in site settings and try again."
      : undefined;

  return {
    message,
    pending,
    // Re-initializing all devices could also request camera access. Only
    // enable the mic on explicit interaction and let the SDK report success.
    retry: blocked
      ? (onRetry ?? (client ? () => client.enableMic(true) : undefined))
      : undefined,
    devices: {
      availableDevices: availableMics,
      selectedDevice: selectedMic,
      updateDevice: updateMic,
    },
  };
}
