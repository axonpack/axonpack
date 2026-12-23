import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { FileRow } from './file-row.component';
import { FileSheet } from './file-sheet.component';
import { DevtoolsToolbar } from '../../../core/components/devtools-toolbar.component';
import { DropdownSelect } from '../../../core/components/ui/dropdown-select.ui';
import { IconButton } from '../../../core/components/ui/icon-button.ui';
import { makeThemedStyles, useThemeColors } from '../../../core/utils/themed-styles.util';
import { SQLITE_PAGE_SIZE } from '../../../support/sqlite/v3/services/query-sqlite.service';
import { lastPageOf, pageLabel } from '../../../support/sqlite/v3/utils/table-summary.util';
import { fileSystemStore, useFileSystemStore } from '../stores/file-system.store';
import { folderPathLabel, type FileSystemEntry } from '../utils/file-entries.util';

export function FileSystemView() {
  const styles = useStyles();
  const COLORS = useThemeColors();
  const { fs, roots, rootIndex, folderUri, entries, page, error } = useFileSystemStore();
  const [openEntry, setOpenEntry] = useState<FileSystemEntry | null>(null);

  // Read on open, not at start, like the Storage and SQLite tabs.
  useEffect(() => {
    fileSystemStore.refresh();
  }, []);

  const root = roots[rootIndex];
  const atRoot = !folderUri || !root || folderUri === root.uri;
  const lastPage = lastPageOf(entries.length);
  const shown = entries.slice(page * SQLITE_PAGE_SIZE, (page + 1) * SQLITE_PAGE_SIZE);

  const open = (entry: FileSystemEntry) =>
    entry.isDirectory ? fileSystemStore.openFolder(entry.uri) : setOpenEntry(entry);

  if (!fs) return null;

  return (
    <View style={styles.container}>
      <DevtoolsToolbar
        leading=<DropdownSelect
          icon="folder"
          accessibilityLabel="Choose a folder"
          options={roots.map(({ label }, index) => ({ id: String(index), label }))}
          activeId={String(rootIndex)}
          onChange={(id) => fileSystemStore.selectRoot(Number(id))}
        />
        trailing={
          <View style={styles.trailing}>
            <IconButton
              name="arrow-upward"
              color={COLORS.textSecondary}
              onPress={() => fileSystemStore.goUp()}
              label="Up one folder"
              disabled={atRoot}
            />
            <IconButton
              name="refresh"
              color={COLORS.textSecondary}
              onPress={() => fileSystemStore.refresh()}
              label="Refresh"
            />
          </View>
        }
      />

      <View style={styles.metaRow}>
        <Text style={styles.path} numberOfLines={1}>
          {folderUri && root ? folderPathLabel(folderUri, root) : root?.label}
        </Text>
        {entries.length > SQLITE_PAGE_SIZE && (
          <>
            <IconButton
              name="chevron-left"
              color={COLORS.textSecondary}
              onPress={() => fileSystemStore.setPage(page - 1)}
              label="Previous page"
              disabled={page === 0}
              dense
            />
            <Text style={styles.meta}>{pageLabel(page, entries.length)}</Text>
            <IconButton
              name="chevron-right"
              color={COLORS.textSecondary}
              onPress={() => fileSystemStore.setPage(page + 1)}
              label="Next page"
              disabled={page >= lastPage}
              dense
            />
          </>
        )}
      </View>

      <ScrollView key={`${folderUri}:${page}`}>
        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          entries.length === 0 && <Text style={styles.empty}>This folder is empty</Text>
        )}
        {shown.map((entry) => (
          <FileRow
            key={entry.uri}
            fs={fs}
            entry={entry}
            onPress={open}
            onLongPress={setOpenEntry}
          />
        ))}
      </ScrollView>

      <FileSheet entry={openEntry} onClose={() => setOpenEntry(null)} />
    </View>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  path: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  meta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  error: {
    padding: 12,
    fontSize: 12,
    color: COLORS.error,
  },
  empty: {
    padding: 12,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
}));
