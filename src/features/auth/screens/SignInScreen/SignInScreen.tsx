import React, { useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import { CircleAlert } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import {
  Image,
  KeyboardAvoidingView,
  ScrollView,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, PasswordField, Text, TextField } from '@ui';
import { useLogin } from '../../hooks/useLogin';

const logo = require('@assets/images/logo_login.png');

/**
 * Fallback sign-in (prototype `signin`): the same username and password as the
 * IST LMS. The usual way in is the "IST Quest" link in the LMS (SsoScreen).
 */
export function SignInScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { form, submit, submitting } = useLogin();
  const { errors } = form.formState;
  const passwordRef = useRef<TextInputInstance>(null);
  const navigation = useNavigation();

  return (
    <SafeAreaView
      style={styles.safe}
      edges={['top', 'bottom']}
      testID="signin.screen"
    >
      {/* Android too: edge-to-edge means the window no longer resizes for the keyboard */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.card}>
            <Image
              source={logo}
              style={styles.logo}
              resizeMode="contain"
              accessibilityRole="image"
              accessibilityLabel="Intellipaat School of Technology"
            />

            <View style={styles.heading}>
              <Text variant="display" accessibilityRole="header">
                Sign in to IST Quest
              </Text>
              <Text variant="bodyLarge" color="textSecondary">
                Use the same username and password as your IST LMS.
              </Text>
            </View>

            <Controller
              control={form.control}
              name="username"
              render={({ field }) => (
                <TextField
                  label="LMS username or email"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="e.g. aarav.mehta"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  textContentType="username"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  editable={!submitting}
                  error={errors.username?.message}
                  testID="signin.username"
                />
              )}
            />

            <Controller
              control={form.control}
              name="password"
              render={({ field }) => (
                <PasswordField
                  ref={passwordRef}
                  label="Password"
                  eyeColor="textPrimary"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Your LMS password"
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={() => submit()}
                  editable={!submitting}
                  error={errors.password?.message}
                  testID="signin.password"
                />
              )}
            />

            {errors.root?.message ? (
              <View
                style={styles.rootError}
                accessibilityRole="alert"
                testID="signin.error"
              >
                <CircleAlert size={18} color={colors.danger} />
                <Text
                  variant="bodyLarge"
                  color="dangerText"
                  style={styles.flex}
                >
                  {errors.root.message}
                </Text>
              </View>
            ) : null}

            <Button
              label="Sign in"
              onPress={submit}
              loading={submitting}
              testID="signin.submit"
            />

            <Text variant="caption" color="textSecondary">
              Faster next time: open Quest from the{' '}
              <Text variant="captionStrong">IST Quest</Text> link in your LMS
              sidebar. Forgot your password?{' '}
              <Text
                variant="captionStrong"
                color="secondary"
                onPress={() =>
                  navigation.navigate('ForgotPassword', {
                    login: form.getValues('username').trim() || undefined,
                  })
                }
                accessibilityRole="link"
                testID="signin.forgot"
              >
                Reset it here.
              </Text>
            </Text>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  flex: { flex: 1 },
  // prototype: one card, centred on the page
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: t.layout.screenPaddingX,
    paddingVertical: t.space.lg,
  },
  // capped so the card doesn't stretch across tablets
  card: { gap: t.space.lg, width: '100%', maxWidth: 400, alignSelf: 'center' },
  // .blogo: 44 high (logo_login.png is 164 × 46)
  logo: { width: 157, height: 44, marginBottom: 2 },
  heading: { gap: t.space.sm },
  rootError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: t.space.sm,
    padding: t.space.md,
    borderRadius: t.radii.md,
    backgroundColor: t.colors.dangerSoft,
  },
}));
