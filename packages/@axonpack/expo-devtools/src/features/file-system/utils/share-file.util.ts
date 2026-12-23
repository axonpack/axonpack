import { Platform, Share } from 'react-native';

export type ShareFile = (uri: string) => Promise<unknown>;

/**
 * The app's own `fileSystem.share` first. React Native's `Share` takes a file URL on iOS only, so on
 * Android there is no Share without one.
 */
export function fileSharer(share: ShareFile | undefined): ShareFile | undefined {
  if (share) return share;
  return Platform.OS === 'ios' ? (uri) => Share.share({ url: uri }) : undefined;
}
