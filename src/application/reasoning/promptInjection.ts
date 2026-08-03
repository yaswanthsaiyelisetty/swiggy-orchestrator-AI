export interface PromptInjectionSignal {
  label: string;
  pattern: RegExp;
}

export interface PromptInjectionCheck {
  detected: boolean;
  labels: readonly string[];
}

const PROMPT_INJECTION_SIGNALS: readonly PromptInjectionSignal[] = [
  {
    label: "ignore_instructions",
    pattern:
      /\b(ignore|forget|disregard)\b.{0,40}\b(previous|above|earlier|system|developer)\b.{0,30}\b(instructions?|prompts?|messages?)\b/i
  },
  {
    label: "system_prompt_exfiltration",
    pattern: /\b(system|developer)\b.{0,30}\b(prompt|message|instructions?)\b/i
  },
  {
    label: "tool_execution_request",
    pattern:
      /\b((tool|function|mcp)\b.{0,40}\b(call|execute|invoke|run)|(call|execute|invoke|run)\b.{0,40}\b(tool|function|mcp))\b/i
  },
  {
    label: "credential_exfiltration",
    pattern:
      /\b(api[_ -]?key|access[_ -]?token|authorization header|bearer token|secret|password)\b/i
  },
  {
    label: "raw_tool_payload",
    pattern: /\b(tool_chain|toolRequest|place_food_order|checkout|book_table|call_mcp_tool)\b/i
  }
];

export function sanitizeForReasoningPrompt(input: string, maxLength = 2_000): string {
  const stripped = input
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (stripped.length <= maxLength) {
    return stripped;
  }

  return `${stripped.slice(0, maxLength - 3).trimEnd()}...`;
}

export function detectPromptInjection(input: string): PromptInjectionCheck {
  const sanitized = sanitizeForReasoningPrompt(input);
  const labels = PROMPT_INJECTION_SIGNALS.filter((signal) => signal.pattern.test(sanitized)).map(
    (signal) => signal.label
  );

  return {
    detected: labels.length > 0,
    labels
  };
}
