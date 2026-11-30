import { HELP, type HelpCommand } from "../../constants/cli/help.const";

const isCommand = (word: string): word is HelpCommand =>
  word !== "main" && Object.keys(HELP).includes(word);

export const unknownCommand = (word: string) =>
  `Unknown command "${word}". Run \`preview --help\` to see the commands.`;

/**
 * The help to print for these words and flag, or null to run the command. `preview`,
 * `preview --help`, `preview <command> --help` and `preview help <command>` print help.
 */
export function helpFor(words: string[], asked: boolean): string | null {
  const [first, second] = words;
  const topic = first === "help" ? second : asked ? first : null;
  if (!first || (first === "help" && !second)) return HELP.main;
  if (topic === null) return null;
  if (topic === undefined) return HELP.main;
  if (!isCommand(topic)) throw new Error(unknownCommand(topic));
  return HELP[topic];
}

/** Node's own parse error, cut to its first sentence, with where to look. */
export function argvError(error: unknown, command: string | undefined) {
  const { code, message } = error as { code?: string; message?: string };
  if (!code?.startsWith("ERR_PARSE_ARGS") || !message) return null;
  const where =
    command && isCommand(command)
      ? `preview ${command} --help`
      : "preview --help";
  return `${message.split(". ")[0].replace(/\.$/, "")}. Run \`${where}\` to see the options.`;
}
