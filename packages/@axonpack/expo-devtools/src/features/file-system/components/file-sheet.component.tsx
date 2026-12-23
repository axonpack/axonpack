import { useState } from 'react';
import { Alert, Image, ScrollView, Text, View } from 'react-native';

import { useDetailStyles } from '../../../core/components/detail-sheet.styles';
import { BottomSheet } from '../../../core/components/ui/bottom-sheet.ui';
import { CopyIconButton } from '../../../core/components/ui/copy-icon-button.ui';
import { HexView } from '../../../core/components/ui/hex-view.ui';
import { IconButton } from '../../../core/components/ui/icon-button.ui';
import { makeThemedStyles, useThemeColors } from '../../../core/utils/themed-styles.util';
import { devtoolsTabStore } from '../../../core/stores/devtools-tab.store';
import { supportsStore, useSupportsStore } from '../../../core/stores/supports.store';
import { REDACTED } from '../../network/services/redact-network.service';
import { isFileDeleteAllowed } from '../services/delete-file.service';
import { findDatabaseOpener, openFileInSQLite } from '../services/open-in-sqlite.service';
import { useFilePreview } from '../services/use-file-preview.service';
import { fileSystemStore, useFileSystemStore } from '../stores/file-system.store';
import { fileStatLabel, type FileSystemEntry } from '../utils/file-entries.util';
import { fileSharer } from '../utils/share-file.util';
import { isSQLiteFile, SQLITE_CLIENT_HINT } from '../utils/sqlite-file.util';
import { TextPreview } from './text-preview.component';

/** A tapped file, or a long-pressed folder: its path and details, a preview, Share and Delete. */
export function FileSheet({
  entry,
  onClose,
}: {
  entry: FileSystemEntry | null;
  onClose: () => void;
}) {
  const styles = useDetailStyles();
  const ownStyles = useStyles();
  const COLORS = useThemeColors();
  const { fs, share } = useFileSystemStore();
  const root = fileSystemStore.getRoot();
  // Keeps the last entry drawn while the sheet slides out, so it doesn't blank mid-animation.
  const [shown, setShown] = useState<FileSystemEntry | null>(entry);
  if (entry !== null && entry !== shown) setShown(entry);
  const preview = useFilePreview(fs, entry);

  const shareFile = preview?.state === 'ready' ? fileSharer(share) : undefined;
  const canDelete = isFileDeleteAllowed() && root !== undefined && !root.readOnly;
  const opener = findDatabaseOpener(useSupportsStore(supportsStore.getSupports));
  const isDatabase =
    preview?.state === 'ready' && shown !== null && isSQLiteFile(shown.name, preview.headBase64);

  const openInSQLite = () => {
    if (!shown || !opener) return;
    openFileInSQLite(opener, shown).catch(() => {});
    devtoolsTabStore.select(opener.id);
    onClose();
  };

  const confirmDelete = () => {
    if (!shown) return;
    const kind = shown.isDirectory ? 'folder' : 'file';
    const what = shown.isDirectory ? 'and everything in it ' : '';
    Alert.alert(`Delete ${kind}?`, `"${shown.name}" ${what}will be removed from the device.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const error = fileSystemStore.deleteEntry(shown);
          if (error) Alert.alert('Could not delete', error);
          else onClose();
        },
      },
    ]);
  };

  return (
    <BottomSheet
      visible={entry !== null}
      onClose={onClose}
      headerContent={
        <View style={styles.toolbar}>
          <Text style={[styles.toolbarNote, ownStyles.name]} numberOfLines={1}>
            {shown?.name}
          </Text>
          {isDatabase && (
            <IconButton
              name="table-chart"
              color={COLORS.textSecondary}
              onPress={openInSQLite}
              label={`Open in ${opener?.title ?? 'SQLite'} tab`}
              disabled={!opener}
              hint={opener ? undefined : SQLITE_CLIENT_HINT}
            />
          )}
          {shareFile && shown && (
            <IconButton
              name="ios-share"
              color={COLORS.textSecondary}
              onPress={() => shareFile(shown.uri).catch(() => {})}
              label="Share file"
            />
          )}
          {canDelete && (
            <IconButton
              name="delete-outline"
              color={COLORS.error}
              onPress={confirmDelete}
              label="Delete"
            />
          )}
        </View>
      }>
      <ScrollView contentContainerStyle={ownStyles.content}>
        {shown && (
          <View style={styles.toolbar}>
            <Text style={[styles.monospace, ownStyles.path]} selectable>
              {shown.uri}
            </Text>
            <CopyIconButton value={shown.uri} />
          </View>
        )}
        {preview?.state === 'loading' && <Text style={ownStyles.meta}>Reading…</Text>}
        {preview?.state === 'error' && <Text style={ownStyles.error}>{preview.error}</Text>}
        {preview?.state === 'redacted' && (
          <>
            {preview.stat && <Text style={ownStyles.meta}>{fileStatLabel(preview.stat)}</Text>}
            <Text style={styles.monospace}>{REDACTED}</Text>
          </>
        )}
        {preview?.state === 'ready' && shown && (
          <>
            <Text style={ownStyles.meta}>{fileStatLabel(preview.stat)}</Text>
            {isDatabase && !opener && <Text style={ownStyles.meta}>{SQLITE_CLIENT_HINT}</Text>}
            {preview.kind === 'image' ? (
              <Image source={{ uri: shown.uri }} style={ownStyles.image} resizeMode="contain" />
            ) : preview.text !== undefined ? (
              <TextPreview name={shown.name} text={preview.text} />
            ) : (
              <>
                {preview.kind === 'text' && (
                  <Text style={ownStyles.meta}>Too large to show as text. The first bytes:</Text>
                )}
                <HexView base64={preview.headBase64} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  content: {
    padding: 12,
    paddingBottom: 24,
    gap: 8,
  },
  name: {
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  path: {
    flex: 1,
    color: COLORS.textSecondary,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  error: {
    fontSize: 12,
    color: COLORS.error,
  },
  image: {
    width: '100%',
    height: 260,
  },
}));
