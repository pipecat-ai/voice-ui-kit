import type { ConversationProps } from "@/components/elements/Conversation";
import Conversation from "@/components/elements/Conversation";
import { Metrics } from "@/components/metrics";
import { TurnLatencyDetails } from "@/components/metrics/TurnLatency";
import { Panel, PanelContent, PanelHeader } from "@/components/ui/panel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TextRenderMode } from "@/types/conversation";
import { LineChartIcon, MessagesSquareIcon } from "lucide-react";
import { memo, useEffect, useState } from "react";

interface ConversationPanelProps {
  /**
   * Disable conversation tab.
   * @default false
   */
  noConversation?: boolean;
  /**
   * Show recent voice response times in the conversation tab.
   * @default false
   */
  showTurnLatency?: boolean;
  /**
   * Disable metrics tab.
   * @default false
   */
  noMetrics?: boolean;
  /**
   * Props for the conversation element.
   */
  conversationElementProps?: Partial<ConversationProps>;
  /**
   * Disable the text input field in the conversation.
   * @default false
   */
  noTextInput?: boolean;
  /**
   * Disable rendering of function call messages in the conversation.
   * Function call data is still captured in the store.
   * @default false
   */
  noFunctionCalls?: boolean;
  /**
   * Text rendering mode for bot messages.
   * @default "karaoke"
   */
  textRenderMode?: TextRenderMode;
  /**
   * Hides the text render mode switch in the panel header.
   * @default false
   */
  noTextRenderModeSwitch?: boolean;
}

export const ConversationPanel: React.FC<ConversationPanelProps> = memo(
  ({
    conversationElementProps,
    noConversation = false,
    showTurnLatency = false,
    noMetrics = false,
    noTextInput = false,
    noFunctionCalls = false,
    textRenderMode,
    noTextRenderModeSwitch = false,
  }) => {
    const [localTextRenderMode, setLocalTextRenderMode] =
      useState<TextRenderMode>(textRenderMode ?? "karaoke");

    useEffect(() => {
      if (textRenderMode !== undefined) {
        setLocalTextRenderMode(textRenderMode);
      }
    }, [textRenderMode]);

    const defaultValue = noConversation ? "metrics" : "conversation";

    return (
      <Tabs className="h-full" defaultValue={defaultValue}>
        <Panel className="h-full max-sm:border-none">
          <PanelHeader variant="noPadding" className="p-1.5 relative">
            <TabsList>
              {!noConversation && (
                <TabsTrigger value="conversation">
                  <MessagesSquareIcon size={20} />
                  Conversation
                </TabsTrigger>
              )}
              {!noMetrics && (
                <TabsTrigger value="metrics">
                  <LineChartIcon size={20} />
                  Metrics
                </TabsTrigger>
              )}
            </TabsList>
            {!noTextRenderModeSwitch && (
              <Select
                value={localTextRenderMode}
                onValueChange={(v) =>
                  setLocalTextRenderMode(v as TextRenderMode)
                }
              >
                <SelectTrigger
                  variant="ghost"
                  size="sm"
                  className="ml-auto w-auto gap-1"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="karaoke">Karaoke</SelectItem>
                  <SelectItem value="captions">Captions</SelectItem>
                  <SelectItem value="instant">Instant</SelectItem>
                </SelectContent>
              </Select>
            )}
          </PanelHeader>
          <PanelContent className="p-0! overflow-hidden h-full">
            {!noConversation && (
              <TabsContent
                value="conversation"
                className={
                  showTurnLatency
                    ? "flex h-full flex-col overflow-hidden [&>div]:min-h-0"
                    : "overflow-hidden h-full"
                }
              >
                {showTurnLatency && <TurnLatencyDetails />}
                <Conversation
                  {...conversationElementProps}
                  noTextInput={
                    conversationElementProps?.noTextInput ?? noTextInput
                  }
                  noFunctionCalls={
                    conversationElementProps?.noFunctionCalls ?? noFunctionCalls
                  }
                  botOutputRenderers={
                    conversationElementProps?.botOutputRenderers
                  }
                  textRenderMode={localTextRenderMode}
                />
              </TabsContent>
            )}
            {!noMetrics && (
              <TabsContent value="metrics" className="h-full">
                <Metrics />
              </TabsContent>
            )}
          </PanelContent>
        </Panel>
      </Tabs>
    );
  },
);

export default ConversationPanel;
