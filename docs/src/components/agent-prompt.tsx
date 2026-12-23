import { Bot } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { agentPromptText } from '@/lib/constants/agent-prompts.const';

/** A prompt to paste into an AI coding agent, which then sets the package up from these docs. */
export function AgentPrompt({ name }: { name: string }) {
  const text = agentPromptText(name);

  return (
    <div className="not-prose my-6 overflow-hidden rounded-xl border bg-fd-card">
      <div className="flex items-center justify-between gap-2 border-b py-1.5 pr-1.5 pl-3.5 text-sm font-medium">
        <span className="flex items-center gap-2">
          <Bot className="size-4 text-fd-primary" />
          Prompt for your AI agent
        </span>
        <CopyButton text={text} label="Copy the prompt" />
      </div>
      <pre className="px-3.5 py-3 text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-fd-muted-foreground">
        {text}
      </pre>
    </div>
  );
}
