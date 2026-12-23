// First, so the patches are in before any module below loads.
import '@axonpack/expo-devtools/boot';
import './boot-request';

import { registerRootComponent } from 'expo';

import App from './App';

registerRootComponent(App);
