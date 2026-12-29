import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  type SelectContentProps,
  SelectGuide,
  SelectItem,
  type SelectProps,
  SelectTrigger,
  type SelectTriggerProps,
  SelectValue,
} from "@/components/ui/select";
import { useMicrophonePicker } from "@/hooks/useMicrophonePicker";
import { cn } from "@/lib/utils";
import type { OptionalMediaDeviceInfo } from "@pipecat-ai/client-react";

export interface DeviceSelectBaseProps
  extends Omit<SelectTriggerProps, "children"> {
  placeholder?: string;
  guide?: React.ReactNode;
  classNames?: {
    selectTrigger?: string;
    selectContent?: string;
    selectItem?: string;
  };
  selectProps?: SelectProps;
  contentProps?: SelectContentProps;
}

export interface DeviceSelectComponentProps extends DeviceSelectBaseProps {
  availableDevices?: MediaDeviceInfo[];
  selectedDevice?: OptionalMediaDeviceInfo;
  updateDevice?: (deviceId: string) => void;
}

export const DeviceSelectComponent = ({
  placeholder = "Device select",
  guide,
  availableDevices,
  selectedDevice,
  updateDevice,
  className,
  classNames,
  selectProps,
  contentProps,
  ...triggerProps
}: DeviceSelectComponentProps) => {
  const selectedValue = selectedDevice?.deviceId ?? "";

  return (
    <Select
      value={selectedValue}
      onValueChange={(v) => updateDevice?.(v)}
      {...selectProps}
    >
      <SelectTrigger
        className={cn(classNames?.selectTrigger, className)}
        {...triggerProps}
      >
        {guide ? <SelectGuide>{guide}</SelectGuide> : null}
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        className={cn(classNames?.selectContent)}
        {...contentProps}
      >
        {availableDevices?.map((device) => (
          <SelectItem
            key={device.deviceId}
            value={device.deviceId}
            className={cn(classNames?.selectItem)}
          >
            {device.label || `Device ${device.deviceId.slice(0, 5)}`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export interface DeviceSelectProps extends DeviceSelectBaseProps {
  /** Override the default enableMic(true) action for custom permission flows. */
  onRetryMicrophone?: () => void;
}

export const DeviceSelect: React.FC<DeviceSelectProps> = ({
  onRetryMicrophone,
  ...props
}) => {
  const { devices, message, pending, retry } =
    useMicrophonePicker(onRetryMicrophone);
  if (message) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-sm">
        <span role="status" aria-busy={pending}>
          {message}
        </span>
        {retry && (
          <Button
            type="button"
            variant={props.variant ?? "outline"}
            size={props.size}
            rounded={props.rounded}
            className={cn(props.classNames?.selectTrigger, props.className)}
            disabled={props.disabled || props.selectProps?.disabled}
            onClick={retry}
          >
            Enable microphone
          </Button>
        )}
      </span>
    );
  }

  return <DeviceSelectComponent {...devices} {...props} />;
};

export default DeviceSelect;
