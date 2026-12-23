import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from './ActionButton';

function writeFile(directory: Directory, name: string, content: string | Uint8Array) {
  const file = new File(directory, name);
  if (!file.exists) file.create();
  file.write(content);
}

async function seedDocuments() {
  const notes = new Directory(Paths.document, 'notes');
  if (!notes.exists) notes.create();
  writeFile(notes, 'hello.txt', 'Hello from the devtools example.\nSecond line, café 🚀\n');
  writeFile(
    Paths.document,
    'profile.json',
    JSON.stringify({ id: 1, name: 'Ada Lovelace', roles: ['admin', 'editor'] }, null, 2)
  );
  // Listed, but shown as [redacted]: `storage.redactKeys` names `session`.
  writeFile(Paths.document, 'session', 'token=abc123');
  // A NUL in the first bytes is what makes the tab show it as hex.
  writeFile(
    Paths.document,
    'blob.bin',
    new Uint8Array(Array.from({ length: 300 }, (_, i) => i % 256))
  );

  const asset = Asset.fromModule(require('../assets/icon.png'));
  await asset.downloadAsync();
  const icon = new File(Paths.document, 'icon.png');
  if (icon.exists) icon.delete();
  if (asset.localUri) new File(asset.localUri).copy(icon);
}

/** The case the tab has to survive: a folder big enough that drawing every row would freeze it. */
function writeManyFiles() {
  const many = new Directory(Paths.document, 'many');
  if (many.exists) many.delete();
  many.create();
  for (let index = 0; index < 5000; index += 1) {
    writeFile(many, `file-${String(index).padStart(4, '0')}.txt`, `file ${index}`);
  }
}

function writeCacheFile() {
  writeFile(Paths.cache, 'last-response.json', JSON.stringify({ cachedAt: Date.now() }));
}

export function FileSystemDemo() {
  const [status, setStatus] = useState('Nothing written yet.');

  async function run(label: string, action: () => void | Promise<void>) {
    setStatus(`${label}…`);
    try {
      await action();
      setStatus(`${label}: done. Open the panel's Files tab and refresh.`);
    } catch (error) {
      setStatus(`${label}: failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Seed the document folder</Text>
      <Text style={styles.hint}>
        Writes a text file in a subfolder, a JSON file, a binary file, an image and a redacted
        session file, so each preview (text, image, hex, redacted) has something to show.
      </Text>
      <View style={styles.row}>
        <ActionButton label="Seed documents" onPress={() => run('Seed documents', seedDocuments)} />
        <ActionButton
          label="Write to cache"
          onPress={() => run('Write to cache', writeCacheFile)}
        />
      </View>

      <Text style={styles.heading}>A big folder</Text>
      <Text style={styles.hint}>
        Writes 5,000 files into documents/many. The tab shows them 50 to a page.
      </Text>
      <View style={styles.row}>
        <ActionButton
          label="Write 5,000 files"
          onPress={() => run('Write 5,000 files', writeManyFiles)}
        />
      </View>

      <Text style={styles.status}>{status}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    gap: 8,
  },
  heading: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '700',
    color: '#11181c',
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
    color: '#687076',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  status: {
    marginTop: 16,
    fontSize: 12,
    color: '#687076',
  },
});
