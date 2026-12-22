/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import { Platform, StyleSheet } from 'react-native';

export interface MarkdownPalette {
  text: string;
  heading: string;
  muted: string;
  link: string;
  border: string;
  codeBackground: string;
  codeText: string;
  codeInlineText: string;
  /** Behind `==highlighted==` text. */
  mark: string;
  /** Callout colours, one per kind of `> [!NOTE]`. */
  note: string;
  tip: string;
  important: string;
  warning: string;
  caution: string;
}

export const CALLOUT_TITLES = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
};

export const LIGHT_PALETTE: MarkdownPalette = {
  text: '#1A1A1A',
  heading: '#111111',
  muted: '#57606A',
  link: '#1F6FEB',
  border: '#D0D7DE',
  codeBackground: '#F6F7F9',
  codeText: '#24292F',
  codeInlineText: '#B02A5B',
  mark: '#FFF3A3',
  note: '#0969DA',
  tip: '#1A7F37',
  important: '#8250DF',
  warning: '#9A6700',
  caution: '#CF222E',
};

export const DARK_PALETTE: MarkdownPalette = {
  text: '#E6E6E6',
  heading: '#FFFFFF',
  muted: '#9DA7B3',
  link: '#58A6FF',
  border: '#3D444D',
  codeBackground: '#161B22',
  codeText: '#E6EDF3',
  codeInlineText: '#FF7B9C',
  mark: '#6B5A00',
  note: '#4493F8',
  tip: '#3FB950',
  important: '#AB7DF8',
  warning: '#D29922',
  caution: '#F85149',
};

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

/**
 * `StyleSheet.create` copies the colours it is given, so the sheet is built per palette rather
 * than once at load. Each entry is a plain style, so a consumer can override one without
 * restating the rest.
 */
export function createStyles(c: MarkdownPalette) {
  const heading = { fontWeight: '700' as const, color: c.heading, marginTop: 8 };
  return StyleSheet.create({
    body: {},
    paragraph: { marginBottom: 12 },
    // Blocks inside a list item sit close to their siblings; the item adds its own gap.
    tight: { marginBottom: 4 },
    flush: { marginBottom: 0 },

    text: { fontSize: 16, lineHeight: 24, color: c.text },
    strong: { fontWeight: '700' },
    em: { fontStyle: 'italic' },
    strike: { textDecorationLine: 'line-through' },
    underline: { textDecorationLine: 'underline' },
    mark: { backgroundColor: c.mark },
    sup: { fontSize: 11 },
    sub: { fontSize: 11 },
    spoiler: { backgroundColor: c.muted, color: c.muted },
    spoilerShown: { backgroundColor: c.codeBackground },
    link: { color: c.link, textDecorationLine: 'underline' },

    heading1: { ...heading, fontSize: 28, lineHeight: 36, marginBottom: 10 },
    heading2: { ...heading, fontSize: 23, lineHeight: 31, marginBottom: 9 },
    heading3: { ...heading, fontSize: 20, lineHeight: 28, fontWeight: '600', marginBottom: 8 },
    heading4: {
      ...heading,
      fontSize: 18,
      lineHeight: 26,
      fontWeight: '600',
      marginTop: 6,
      marginBottom: 6,
    },
    heading5: {
      ...heading,
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '600',
      marginTop: 6,
      marginBottom: 6,
    },
    heading6: {
      ...heading,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '600',
      color: c.muted,
      marginTop: 6,
      marginBottom: 6,
    },

    codeInline: {
      fontFamily: mono,
      fontSize: 14,
      backgroundColor: c.codeBackground,
      color: c.codeInlineText,
    },
    codeBlock: {
      backgroundColor: c.codeBackground,
      borderRadius: 6,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      padding: 12,
      marginBottom: 12,
    },
    // Room for the scroll indicator, which is drawn over the last line of code.
    codeScroll: { paddingBottom: 8 },
    codeHeader: { flexDirection: 'row', gap: 16, marginBottom: 6 },
    // Pushes Wrap and Copy to the right edge.
    codeBlockLangName: { flex: 1 },
    codeButtonOn: { color: c.link },
    codeBlockText: { fontFamily: mono, fontSize: 13.5, lineHeight: 20, color: c.codeText },
    codeBlockLang: {
      fontFamily: mono,
      fontSize: 11,
      color: c.muted,
      textTransform: 'uppercase',
    },

    placeholder: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: c.codeBackground,
      borderRadius: 6,
      padding: 12,
      marginBottom: 12,
    },
    placeholderText: { fontSize: 14, lineHeight: 20, color: c.muted },

    list: { marginBottom: 12 },
    listItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
    listMarker: { fontSize: 16, lineHeight: 24, color: c.muted, marginEnd: 8, minWidth: 20 },
    listContent: { flex: 1 },
    checkbox: {
      width: 16,
      height: 16,
      marginTop: 4,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: c.muted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxChecked: { backgroundColor: c.link, borderColor: c.link },
    checkboxMark: { color: '#FFFFFF', fontSize: 11, lineHeight: 14, fontWeight: '700' },

    math: { fontStyle: 'italic' },
    mathBlock: { fontStyle: 'italic', textAlign: 'center', marginBottom: 12 },

    details: { marginBottom: 12 },
    detailsSummary: { fontWeight: '600' },
    detailsBody: { paddingStart: 14, paddingTop: 6 },

    definitionTerm: { fontWeight: '700' },
    definition: { paddingStart: 16, marginBottom: 4 },

    blockquote: {
      borderStartWidth: 3,
      borderStartColor: c.border,
      paddingStart: 12,
      marginBottom: 12,
    },

    table: { marginBottom: 12 },
    tableContent: { paddingBottom: 8 },
    tableBox: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      borderRadius: 6,
      overflow: 'hidden',
    },
    tableRow: { flexDirection: 'row' },
    tableHeaderRow: { backgroundColor: c.codeBackground },
    tableCell: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      justifyContent: 'center',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    tableCellBorder: { borderStartWidth: StyleSheet.hairlineWidth, borderStartColor: c.border },
    tableHeader: { fontWeight: '700' },
    flushBorder: { borderBottomWidth: 0 },

    footnotesRule: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginTop: 8,
      marginBottom: 12,
    },
    footnote: { flexDirection: 'row', marginBottom: 4 },
    footnoteLabel: { fontSize: 14, lineHeight: 24, color: c.muted, marginEnd: 6, minWidth: 20 },
    footnoteRef: { fontSize: 12, color: c.link },

    imageBox: { marginBottom: 12 },
    image: { borderRadius: 6 },
    imagePlaceholder: { width: '100%', aspectRatio: 16 / 9, backgroundColor: c.codeBackground },
    imageAlt: { color: c.muted, fontStyle: 'italic', marginBottom: 12 },

    callout: { borderStartWidth: 4, paddingVertical: 4 },
    calloutTitle: { fontSize: 15, lineHeight: 22, fontWeight: '700', marginBottom: 4 },

    rule: { height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginVertical: 16 },

    cursor: { color: c.link },
  });
}

export type MarkdownStyleSheet = ReturnType<typeof createStyles>;
export type MarkdownStyles = Partial<Record<keyof MarkdownStyleSheet, object>>;

export function mergeStyles(base: MarkdownStyleSheet, custom?: MarkdownStyles): MarkdownStyleSheet {
  if (!custom) return base;
  const out: Record<string, unknown> = { ...base };
  for (const k of Object.keys(custom) as (keyof MarkdownStyleSheet)[]) {
    out[k] = [base[k], custom[k]];
  }
  return out as MarkdownStyleSheet;
}
