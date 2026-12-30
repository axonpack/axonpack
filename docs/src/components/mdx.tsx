import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import type { MDXComponents } from 'mdx/types';
import { AgentPrompt } from './agent-prompt';
import { PackageCards } from './package-cards';
import { LatestRelease, NpmAlias, VersionRange } from './latest-release';
import { ReleaseMeta } from './release-meta';
import { Platforms } from './platforms';

// Anything an .mdx page uses without importing it has to be listed here — fumadocs' own defaults
// cover Card/Cards/Callout and the code block, and no more.
export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Tabs,
    Tab,
    Steps,
    Step,
    Accordions,
    Accordion,
    AgentPrompt,
    PackageCards,
    LatestRelease,
    NpmAlias,
    VersionRange,
    ReleaseMeta,
    Platforms,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
