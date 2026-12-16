import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { typography } from '@theme';
import { Text } from '@ui';
import { P, T } from './proto';

/** .av (plain pass): soft disc, ink initials, 1 px line border. */
export function ProtoAvatar({
  initials,
  size = 40,
  style,
}: {
  initials: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.av,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      <Text
        style={[
          size < 40 ? typography.captionStrong : typography.initials,
          T.ink,
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  av: {
    backgroundColor: P.soft,
    borderWidth: 1,
    borderColor: P.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
