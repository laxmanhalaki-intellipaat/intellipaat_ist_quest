import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme, type ColorToken } from '@theme';
import { Touchable } from '../../primitives/Touchable';
import { TextField, type TextFieldProps } from '../TextField';

type Props = Omit<TextFieldProps, 'right' | 'secureTextEntry'> & {
  /** Eye icon colour: muted grey (Change Password) or textPrimary (Login) */
  eyeColor?: ColorToken;
};

/** TextField with a show / hide password eye on the right. */
export function PasswordField({
  eyeColor = 'textMuted',
  testID,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  // the icon shows the current state: open eye = password visible
  const Icon = visible ? Eye : EyeOff;
  return (
    <TextField
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      testID={testID}
      right={
        <Touchable
          onPress={() => setVisible(v => !v)}
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          testID={testID ? `${testID}.toggle` : undefined}
        >
          <Icon size={22} color={colors[eyeColor]} />
        </Touchable>
      }
      {...rest}
    />
  );
}
