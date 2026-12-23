import { createMMKV } from 'react-native-mmkv';

/** The app's key-value store. The devtools Storage tab lists it. */
export const storage = createMMKV({ id: 'app' });
