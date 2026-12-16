import React, { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ToastLib, { type ToastConfig } from 'react-native-toast-message';
import { layout } from '@theme';
import { APP_TOAST_TYPE, setToastOffsets, type AppToastProps } from './toast';
import { ToastMessage } from './ToastMessage';

const config: ToastConfig = {
  [APP_TOAST_TYPE]: ({ text1, props, hide }) => {
    const { variant, icon, action } = (props ?? {}) as AppToastProps;
    return (
      <ToastMessage
        message={text1 ?? ''}
        variant={variant}
        icon={icon}
        action={
          action && {
            label: action.label,
            onPress: () => {
              hide();
              action.onPress();
            },
          }
        }
      />
    );
  },
};

/** Mount once, inside SafeAreaProvider + ThemeProvider. Show toasts with `toast` / `toastPresets`. */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const aboveTabBar = insets.bottom + layout.tabBarHeight + layout.toastOffset;
  const bottom = insets.bottom + layout.toastOffset;

  useEffect(() => {
    setToastOffsets({ aboveTabBar, bottom });
  }, [aboveTabBar, bottom]);

  return (
    <ToastLib config={config} position="bottom" bottomOffset={aboveTabBar} />
  );
}
