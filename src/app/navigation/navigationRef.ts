import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** Navigate from outside React components (push handlers, interceptors). */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
