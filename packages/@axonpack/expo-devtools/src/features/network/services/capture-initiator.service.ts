import { parseStack, type StackFrame } from '../../../core/utils/parse-stack.util';

/**
 * Stacks are captured for every request, so this is deliberately the cheap half of the work: throw
 * an error, keep its frames, and stop. Turning those frames into file names and a source excerpt
 * costs a round trip to the dev server, so it waits until someone opens the Initiator tab.
 *
 * Call it straight from the patched function, before any `await`. Then the stack is this function,
 * that patched function, and the app's call, so the first two are dropped by position. Matching
 * them by file name worked only in source: a bundle has no file names, so the capture frames showed
 * up as the request's initiator.
 */
export function captureInitiatorFrames(): StackFrame[] {
  return parseStack(new Error().stack ?? null).slice(2);
}

/** The frame a reader wants first: the nearest one that is the app's own code. */
export function primaryInitiatorFrame(frames: StackFrame[]): StackFrame | null {
  return frames.find((frame) => !frame.vendor) ?? frames[0] ?? null;
}
