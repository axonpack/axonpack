import { Platform, Share } from 'react-native';

import { encodeBase64 } from '../../../../core/utils/base64.util';

/**
 * Hands text to the OS share sheet, the same `Share`-only route the network and storage exports
 * take. On iOS a `data:` URL goes with it so the sheet has a named attachment for Files and Mail;
 * Android's `Share` takes text only.
 */
export async function shareSQLiteText(title: string, text: string, mimeType: string) {
  try {
    if (Platform.OS === 'ios') {
      await Share.share({
        title,
        message: text,
        url: `data:${mimeType};base64,${encodeBase64(text)}`,
      });
      return;
    }
    await Share.share({ title, message: text });
  } catch {
    // The user dismissed the sheet, or there's nothing installed to share to.
  }
}
