import { createApp } from '../src/app';
import { assertBootEnvironment } from '../src/config/env';

assertBootEnvironment();

const app = createApp();

export default app;