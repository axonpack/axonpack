import { startBootCapture } from '../features/network/services/boot-capture.service';

// Development only, since the config that gates the rest of the package is not read yet.
if (__DEV__) startBootCapture();
