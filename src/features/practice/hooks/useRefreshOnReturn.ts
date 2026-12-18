import { useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';

/**
 * Calls `refresh` when the student comes back to this screen (e.g. from Code
 * Lab with a new solve), not on its first focus. `key` re-subscribes it.
 */
export function useRefreshOnReturn(refresh: () => void, key: string) {
  const navigation = useNavigation();
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const left = useRef(false);
  useEffect(() => {
    const offBlur = navigation.addListener('blur', () => {
      left.current = true;
    });
    const offFocus = navigation.addListener('focus', () => {
      if (left.current) refreshRef.current();
      left.current = false;
    });
    return () => {
      offBlur();
      offFocus();
    };
  }, [navigation, key]);
}
