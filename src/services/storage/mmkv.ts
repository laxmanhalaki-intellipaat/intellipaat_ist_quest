import { createMMKV } from 'react-native-mmkv';
import { MMKV_ID } from '@config/constants';

export const storage = createMMKV({ id: MMKV_ID });
