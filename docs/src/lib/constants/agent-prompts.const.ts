// The prompt each package shows above its install command. One template, plus a line per package
// for what is particular to it. The prompt points at the live pages for the steps, so it never
// carries a version or a setting that could go stale.
const DOCS = "https://axonpack.dev/llms.mdx/docs";

export type AgentPromptEntry = {
  /** Replaces the first sentence, for a prompt that does something other than add a package. */
  start?: string;
  /** What the prompt names in its first sentence. Not used when `start` is set. */
  pkg: string;
  /** Pages under `docs/content/docs/<name>/`; an empty string is the overview. */
  pages: string[];
  /** Only what is particular to this package. */
  extra: string;
  /** Not published yet, so the docs check skips it. Remove once the docs section is on main. */
  unreleased?: true;
};

/** Keyed by the docs folder name. */
export const AGENT_PROMPTS: Record<string, AgentPromptEntry> = {
  "expo-devtools": {
    pkg: "@axonpack/expo-devtools",
    pages: ["installation", "quick-start", "production"],
    extra:
      "Mount the provider once at the root, and wrap the Metro config with `withDevtools` from `@axonpack/expo-devtools/metro` (required, as the quick start says). Turn it off in production with `config.enabled`, as the production page says.",
  },
  preview: {
    pkg: "@axonpack/preview",
    pages: ["installation", "quick-start", "app-setup"],
    extra:
      "Add the config plugin, put the list on a screen QA can reach, and ask me for the bucket address and keys. The write key is for publishing only, so keep it out of the app.",
  },
  "in-app-updates": {
    pkg: "@axonpack/in-app-updates",
    pages: ["installation", "quick-start"],
    extra:
      "Add `<UpdatePrompt />` to the root component. Use a mock version only under `__DEV__`.",
  },
  "expo-device-insights": {
    pkg: "@axonpack/expo-device-insights",
    pages: ["installation", "quick-start", "permissions"],
    extra:
      "It runs on Android and iOS; screen time and app usage are Android only. Tell me which readings the app needs, and send me to the settings screen for usage access, which Android makes the user grant.",
  },
  "react-native-devtools-tab": {
    pkg: "@axonpack/react-native-devtools-tab",
    pages: ["installation", "quick-start", "production"],
    extra:
      "Wrap the Metro config as the installation page says, and keep the tab out of production builds.",
  },
  "react-pretty-print": {
    pkg: "@axonpack/react-pretty-print",
    pages: ["installation", "json-tree"],
    extra:
      "Check whether this is a web app or a React Native app, and use the entry point for it.",
  },
  "streaming-markdown": {
    pkg: "@axonpack/streaming-markdown",
    pages: ["installation", "quick-start"],
    extra: "Show it where the app renders model replies, or ask me where that is.",
  },
  axonpdf: {
    pkg: "@axonpdf/react",
    pages: ["getting-started"],
    extra:
      "In a React Native or Expo app, use `@axonpdf/react-native` instead, as the overview says.",
  },
  inlayer: {
    start:
      "Set up inlayer: `@inlayer/web` in the web app, and the inlayer host package in the native app.",
    pkg: "@inlayer/web",
    pages: ["installation", "web"],
    extra:
      "Check whether the native app is React Native, Flutter or Kotlin Multiplatform, and follow that host's setup page. Use the same inlayer version on both sides.",
  },
  "kmp-query": {
    pkg: "dev.axonpack.kmp-query:kmp-query",
    pages: ["installation", "quick-start"],
    extra:
      "Add the Compose artifact too if the app uses Compose, and wrap the app in `QueryClientProvider` once near the root. Ask me for the `online` flow if the app should pause when offline.",
  },
  "expo-template": {
    start:
      "Create a new app from the Axonpack Expo template. Ask me for the app name, then run `npx create-expo-app@latest <name> --template @axonpack/expo-template`.",
    pkg: "@axonpack/expo-template",
    pages: [""],
    extra: "Read the template's page for what it includes, and for what to change first.",
    unreleased: true,
  },
};

/** The markdown copy of a docs page, which is what an agent reads. */
export function markdownUrl(name: string, page: string): string {
  return `${DOCS}/${name}${page ? `/${page}` : ""}/content.md`;
}

export function agentPromptText(name: string): string {
  const entry = AGENT_PROMPTS[name];
  if (!entry) throw new Error(`No agent prompt for "${name}"`);
  const pages = entry.pages.map((page) => markdownUrl(name, page)).join(", ");
  return [
    entry.start ?? `Set up ${entry.pkg} in this app.`,
    `If you have the axonpack skill, use it. If not, read ${DOCS}/agent-guide/content.md and follow it, then read ${pages}.`,
    entry.extra,
    "Use this project's package manager. Keep my existing files, and ask me before you upgrade anything or when you need a key. Never put a secret in the app or in git.",
    "When you finish, run the checks those pages give and the project's typecheck, then tell me what is left, such as a new native build.",
  ].join("\n");
}

/** Swaps each `<AgentPrompt name="x" />` for the prompt as a code block, for the markdown copy an AI reads. */
export function inlineAgentPrompts(markdown: string): string {
  return markdown.replace(
    /<AgentPrompt name="([^"]+)" \/>/g,
    (_tag, name: string) => `\`\`\`text\n${agentPromptText(name)}\n\`\`\``,
  );
}
