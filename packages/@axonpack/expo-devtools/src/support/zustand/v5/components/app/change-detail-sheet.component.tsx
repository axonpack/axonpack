import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { JsonTree } from '../../../../../core/components/json-tree';
import { StateDiff } from '../../../../../core/components/state-diff.component';
import { BottomSheet } from '../../../../../core/components/ui/bottom-sheet.ui';
import { CollapsibleSection } from '../../../../../core/components/ui/collapsible-section.ui';
import { InsetPadding } from '../../../../../core/components/ui/inset-padding.ui';
import { MONOSPACE } from '../../../../../core/constants/typography.const';
import type { JsonValue } from '../../../../../core/utils/json-tree.util';
import { makeThemedStyles } from '../../../../../core/utils/themed-styles.util';
import type { ZustandChangeEntry } from '../../stores/zustand.store';
import { formatClockTime } from '../../utils/format-zustand.util';

export function ChangeDetailSheet({
  entry,
  onClose,
}: {
  entry: ZustandChangeEntry | null;
  onClose: () => void;
}) {
  const styles = useStyles();
  const [renderedEntry, setRenderedEntry] = useState<ZustandChangeEntry | null>(null);
  const [prevEntry, setPrevEntry] = useState<ZustandChangeEntry | null>(null);

  // Keeps the last entry rendered while the sheet slides out, so it doesn't blank mid-animation.
  if (entry !== prevEntry) {
    setPrevEntry(entry);
    if (entry) setRenderedEntry(entry);
  }

  const active = entry ?? renderedEntry;
  if (!active) return null;

  return (
    <BottomSheet
      visible={entry !== null}
      onClose={onClose}
      headerContent={
        <Text style={styles.title} numberOfLines={1} selectable>
          {active.store}
        </Text>
      }>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Time</Text>
          <Text style={styles.infoValue} selectable>
            {formatClockTime(active.timestamp)}
          </Text>
        </View>

        <CollapsibleSection title="Diff">
          <StateDiff before={active.prevState} after={active.state} />
        </CollapsibleSection>

        <CollapsibleSection title="State after" initiallyExpanded={false}>
          <JsonTree value={(active.state ?? null) as JsonValue} defaultExpanded={false} />
        </CollapsibleSection>
        <InsetPadding edge="bottom" />
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  title: {
    flex: 1,
    paddingLeft: 12,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  content: {
    flexGrow: 0,
  },
  contentContainer: {
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    width: 80,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.keyAccent,
  },
  infoValue: {
    flex: 1,
    fontFamily: MONOSPACE,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
}));
