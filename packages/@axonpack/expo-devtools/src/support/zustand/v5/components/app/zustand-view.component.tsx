import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ChangeDetailSheet } from './change-detail-sheet.component';
import { ChangeRow } from './change-row.component';
import { SetValueSheet } from './set-value-sheet.component';
import { StoreState } from './store-state.component';
import { DevtoolsToolbar } from '../../../../../core/components/devtools-toolbar.component';
import { StoreSelect } from '../../../../../core/components/store-select.component';
import { CollapsibleSection } from '../../../../../core/components/ui/collapsible-section.ui';
import { IconButton } from '../../../../../core/components/ui/icon-button.ui';
import { InsetPadding } from '../../../../../core/components/ui/inset-padding.ui';
import { SearchInput } from '../../../../../core/components/ui/search-input.ui';
import { HIT_SLOP } from '../../../../../core/constants/metrics.const';
import { animateNextLayout } from '../../../../../core/utils/layout-animation.util';
import { buildMatcher } from '../../../../../core/utils/text-search.util';
import { makeThemedStyles, useThemeColors } from '../../../../../core/utils/themed-styles.util';
import { useZustandViewStore, zustandViewStore } from '../../stores/zustand-view.store';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';
import type { ZustandChangeEntry } from '../../types/zustand.type';
import { visibleChanges } from '../../utils/format-zustand.util';

function keyExtractor(entry: ZustandChangeEntry): string {
  return entry.id;
}

export function ZustandView() {
  const styles = useStyles();
  const COLORS = useThemeColors();
  const allEntries = useZustandStore(zustandStore.getSnapshot);
  const picked = useZustandStore(zustandStore.getPickedStore);
  const paused = useZustandStore(zustandStore.isPaused);
  const allNames = useZustandStore(zustandStore.getStoreNames);
  // The picked store's state and changes, or every store's with "All stores".
  const names = picked === null ? allNames : [picked];
  const entries = useMemo(
    () => (picked === null ? allEntries : visibleChanges(allEntries, null, picked)),
    [allEntries, picked]
  );
  const { filters, filtersOpen, stateOpen, changesOpen } = useZustandViewStore();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [setOpen, setSetOpen] = useState(false);

  const matcher = useMemo(
    () => buildMatcher({ text: filters.search, ...filters.modes }),
    [filters.search, filters.modes]
  );
  const visible = useMemo(() => visibleChanges(entries, matcher), [entries, matcher]);

  const renderRow = useCallback(
    ({ item }: { item: ZustandChangeEntry }) => (
      <ChangeRow entry={item} matcher={matcher} onPress={(entry) => setSelectedId(entry.id)} />
    ),
    [matcher]
  );

  const selected = selectedId === null ? null : (entries.find((e) => e.id === selectedId) ?? null);

  return (
    <View style={styles.container}>
      <DevtoolsToolbar
        paused={paused}
        onTogglePaused={() => zustandStore.setPaused(!paused)}
        onClear={zustandStore.clear}
        clearLabel="Clear changes"
        leading=<StoreSelect names={allNames} picked={picked} onChange={zustandStore.pickStore} />>
        <IconButton
          name="filter-list"
          color={filtersOpen ? COLORS.accent : COLORS.textSecondary}
          active={filtersOpen}
          onPress={() => {
            animateNextLayout();
            zustandViewStore.setFiltersOpen(!filtersOpen);
          }}
          label="Filter"
        />
        <TouchableOpacity
          hitSlop={HIT_SLOP.default}
          accessibilityLabel="Set a value"
          onPress={() => setSetOpen(true)}
          style={styles.set}>
          <MaterialIcons name="edit" size={13} color={COLORS.accent} />
          <Text style={styles.setLabel}>Set</Text>
        </TouchableOpacity>
      </DevtoolsToolbar>

      <FlatList
        data={changesOpen ? visible : []}
        keyExtractor={keyExtractor}
        renderItem={renderRow}
        initialNumToRender={15}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.sections}>
            <CollapsibleSection
              title="Current state"
              count={names.length}
              expanded={stateOpen}
              onToggle={zustandViewStore.toggleState}>
              {stateOpen ? names.map((name) => <StoreState key={name} name={name} />) : null}
            </CollapsibleSection>
            <CollapsibleSection
              title="Changes"
              count={visible.length}
              expanded={changesOpen}
              onToggle={zustandViewStore.toggleChanges}>
              {null}
            </CollapsibleSection>
            {changesOpen && filtersOpen && (
              <View style={styles.filters}>
                <SearchInput
                  value={filters.search}
                  onChangeText={(search) => zustandViewStore.patchFilters({ search })}
                  modes={filters.modes}
                  onModesChange={(modes) => zustandViewStore.patchFilters({ modes })}
                  placeholder="Filter by store or key"
                  invalid={matcher?.invalid ?? false}
                />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          changesOpen ? (
            <Text style={styles.empty}>
              {entries.length === 0 ? 'No changes recorded yet' : 'No changes match your filter'}
            </Text>
          ) : undefined
        }
        ListFooterComponent=<InsetPadding edge="bottom" />
      />

      <ChangeDetailSheet entry={selected} onClose={() => setSelectedId(null)} />
      <SetValueSheet visible={setOpen} onClose={() => setSetOpen(false)} />
    </View>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  set: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.sectionTint,
  },
  setLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  sections: {
    paddingHorizontal: 12,
  },
  filters: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  empty: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: 24,
  },
}));
