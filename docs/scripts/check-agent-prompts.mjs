// Fails when a prompt points at a docs page that does not exist, so a renamed or removed page
// cannot leave a copy-paste prompt that sends an agent to a 404.
import { existsSync } from "node:fs";
import { AGENT_PROMPTS, agentPromptText, inlineAgentPrompts } from "../src/lib/constants/agent-prompts.const.ts";

const missing = [];
for (const [name, { pages, unreleased }] of Object.entries(AGENT_PROMPTS)) {
  if (unreleased) continue;
  for (const page of ["agent-guide", ...pages.map((p) => `${name}/${p}`.replace(/\/$/, ""))]) {
    const base = `content/docs/${page}`;
    if (!existsSync(`${base}.mdx`) && !existsSync(`${base}/index.mdx`)) missing.push(`${name}: ${page}`);
  }
}
if (missing.length) {
  console.error(`Agent prompts point at missing docs pages:\n${missing.join("\n")}`);
  process.exit(1);
}
const inlined = inlineAgentPrompts('<AgentPrompt name="expo-devtools" />');
if (inlined !== `\`\`\`text\n${agentPromptText("expo-devtools")}\n\`\`\``) {
  console.error("The markdown copy does not hold the prompt as a code block.");
  process.exit(1);
}
console.log("Agent prompts: every page exists, and the markdown copy holds the prompt.");
