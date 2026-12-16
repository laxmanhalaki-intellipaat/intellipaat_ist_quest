import React, { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ChevronLeft, WifiOff } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { ApiError, getErrorMessage } from '@services/api';
import { useAppDispatch } from '@store/hooks';
import { makeStyles, sizes } from '@theme';
import {
  Button,
  Card,
  IconButton,
  PasswordField,
  Text,
  TextField,
  toast,
} from '@ui';
import { authApi } from '../../api/auth.api';
import { FormError } from '../../components/FormError';
import { resetPassword } from '../../store/auth.thunks';
import {
  CONFIRM_MISMATCH,
  PASSWORD_HINT,
  confirmMatches,
  newPassword,
} from '../../utils/passwordRules';

type Params = { ForgotPassword: { login?: string } | undefined };

const requestSchema = z.object({
  login: z.string().trim().min(1, 'Enter your username or email'),
});
const resetSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit code from the email'),
    newPassword,
    confirm: z.string().min(1, 'Type the new password again'),
  })
  .refine(confirmMatches, CONFIRM_MISMATCH);

type ResetForm = z.infer<typeof resetSchema>;

const isConnection = (e: unknown) =>
  !(e instanceof ApiError) ||
  e.kind === 'network' ||
  e.kind === 'timeout' ||
  e.kind === 'server';

/** Seconds left until `at` (ms), ticking every second; 0 once passed. */
function useSecondsUntil(at: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (at <= now) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [at, now]);
  return Math.max(0, Math.ceil((at - now) / 1000));
}

/**
 * Sign in → "Forgot your password?". Step 1 emails a 6-digit code
 * (POST /auth/forgot-password); step 2 takes the code and a new password
 * (POST /auth/reset-password), which signs the student in: RootNavigator then
 * swaps to the app. Every other session of the account ends.
 */
export function ForgotPasswordScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<Params, 'ForgotPassword'>>();
  const dispatch = useAppDispatch();

  const [login, setLogin] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const resendIn = useSecondsUntil(resendAt);
  const [sending, setSending] = useState(false);

  const request = useForm<{ login: string }>({
    resolver: zodResolver(requestSchema),
    defaultValues: { login: route.params?.login ?? '' },
  });
  const reset = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: { code: '', newPassword: '', confirm: '' },
  });
  const newRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const sendCode = async (value: string) => {
    toast.hide();
    setSending(true);
    try {
      const r = await authApi.forgotPassword(value.trim());
      setLogin(value.trim());
      setSentMessage(r.message);
      setResendAt(Date.now() + r.resendAfter * 1000);
      return true;
    } catch (e) {
      if (isConnection(e))
        toast.error(getErrorMessage(e), { icon: WifiOff, placement: 'bottom' });
      else request.setError('root', { message: getErrorMessage(e) });
      return false;
    } finally {
      setSending(false);
    }
  };

  const submitRequest = request.handleSubmit(v => sendCode(v.login));

  const resend = async () => {
    if (!login || resendIn > 0 || sending) return;
    if (await sendCode(login)) toast.success('We sent a new code');
  };

  const submitReset = reset.handleSubmit(async v => {
    if (!login) return;
    toast.hide();
    const result = await dispatch(
      resetPassword({ login, code: v.code, newPassword: v.newPassword }),
    );
    if (!resetPassword.rejected.match(result)) return; // signed in
    const f = result.payload ?? {
      code: null,
      message: "Couldn't reset your password. Please try again.",
    };
    if (f.code === 'istc_reset_code_invalid')
      reset.setError('code', { message: f.message });
    else if (f.code === 'istc_weak_password')
      reset.setError('newPassword', { message: f.message });
    else if (!f.code)
      toast.error(f.message, { icon: WifiOff, placement: 'bottom' });
    else reset.setError('root', { message: f.message });
  });

  const resetting = reset.formState.isSubmitting;

  return (
    <SafeAreaView
      style={styles.safe}
      edges={['top', 'bottom']}
      testID="forgot.screen"
    >
      <View style={styles.topBar}>
        <IconButton
          icon={ChevronLeft}
          size={sizes.headerButton}
          onPress={() =>
            login ? setLogin(null) : navigation.goBack()
          }
          accessibilityLabel="Go back"
          testID="forgot.back"
        />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.card}>
            <View style={styles.heading}>
              <Text variant="display" accessibilityRole="header">
                {login ? 'Set a new password' : 'Reset your password'}
              </Text>
              <Text variant="bodyLarge" color="textSecondary">
                {login
                  ? sentMessage
                  : "Enter your username or email. We'll email you a 6-digit code."}
              </Text>
            </View>

            {!login ? (
              <>
                <Controller
                  control={request.control}
                  name="login"
                  render={({ field }) => (
                    <TextField
                      label="Username or email"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="e.g. aarav.mehta"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="username"
                      textContentType="username"
                      returnKeyType="send"
                      onSubmitEditing={() => submitRequest()}
                      editable={!sending}
                      error={request.formState.errors.login?.message}
                      testID="forgot.login"
                    />
                  )}
                />
                <FormError
                  message={request.formState.errors.root?.message}
                  testID="forgot.error"
                />
                <Button
                  label="Send code"
                  onPress={submitRequest}
                  loading={sending}
                  testID="forgot.send"
                />
              </>
            ) : (
              <>
                <Controller
                  control={reset.control}
                  name="code"
                  render={({ field }) => (
                    <TextField
                      label="6-digit code"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="123456"
                      keyboardType="number-pad"
                      maxLength={6}
                      autoComplete="one-time-code"
                      textContentType="oneTimeCode"
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => newRef.current?.focus()}
                      editable={!resetting}
                      error={reset.formState.errors.code?.message}
                      testID="forgot.code"
                    />
                  )}
                />
                <Controller
                  control={reset.control}
                  name="newPassword"
                  render={({ field }) => (
                    <PasswordField
                      ref={newRef}
                      label="New password"
                      placeholder="At least 8 characters"
                      eyeColor="textPrimary"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      autoComplete="new-password"
                      textContentType="newPassword"
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => confirmRef.current?.focus()}
                      editable={!resetting}
                      error={reset.formState.errors.newPassword?.message}
                      testID="forgot.new"
                    />
                  )}
                />
                <Text variant="caption" color="textSecondary">
                  {PASSWORD_HINT}
                </Text>
                <Controller
                  control={reset.control}
                  name="confirm"
                  render={({ field }) => (
                    <PasswordField
                      ref={confirmRef}
                      label="Confirm new password"
                      placeholder="Type the new password again"
                      eyeColor="textPrimary"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      autoComplete="new-password"
                      textContentType="newPassword"
                      returnKeyType="go"
                      onSubmitEditing={() => submitReset()}
                      editable={!resetting}
                      error={reset.formState.errors.confirm?.message}
                      testID="forgot.confirm"
                    />
                  )}
                />
                <FormError
                  message={reset.formState.errors.root?.message}
                  testID="forgot.error"
                />
                <Button
                  label="Reset password and sign in"
                  onPress={submitReset}
                  loading={resetting}
                  testID="forgot.reset"
                />
                <Text variant="caption" color="textSecondary">
                  No email?{' '}
                  {resendIn > 0 ? (
                    <Text variant="caption" color="textSecondary">
                      You can ask for a new code in {resendIn}s.
                    </Text>
                  ) : (
                    <Text
                      variant="captionStrong"
                      color="secondary"
                      onPress={resend}
                      accessibilityRole="link"
                      testID="forgot.resend"
                    >
                      Send a new code
                    </Text>
                  )}
                </Text>
              </>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  flex: { flex: 1 },
  topBar: { paddingHorizontal: t.layout.screenPaddingX },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: t.layout.screenPaddingX,
    paddingVertical: t.space.lg,
  },
  card: { gap: t.space.lg, width: '100%', maxWidth: 400, alignSelf: 'center' },
  heading: { gap: t.space.sm },
}));
