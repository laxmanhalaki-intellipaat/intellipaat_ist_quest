import React, { useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, WifiOff } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import { ApiError, errorCode, getErrorMessage } from '@services/api';
import { webSession } from '@services/webSession';
import { useAppSelector } from '@store/hooks';
import { makeStyles, sizes } from '@theme';
import {
  Button,
  Card,
  IconButton,
  PasswordField,
  Screen,
  Text,
  toast,
} from '@ui';
import { authApi } from '../../api/auth.api';
import { FormError } from '../../components/FormError';
import {
  CONFIRM_MISMATCH,
  PASSWORD_HINT,
  confirmMatches,
  newPassword,
} from '../../utils/passwordRules';

const schema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    newPassword,
    confirm: z.string().min(1, 'Type the new password again'),
  })
  .refine(confirmMatches, CONFIRM_MISMATCH)
  .refine(v => v.newPassword !== v.current, {
    message: 'Choose a password different from your current one',
    path: ['newPassword'],
  });

type Form = z.infer<typeof schema>;

/**
 * Account → Change Password (and My Profile). POST /auth/change-password:
 * this device gets new tokens and stays signed in; every other device is
 * signed out by the server.
 */
export function ChangePasswordScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const email = useAppSelector(st => st.auth.user?.email ?? '');
  const insets = useSafeAreaInsets();
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { current: '', newPassword: '', confirm: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const newRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const submit = form.handleSubmit(async v => {
    toast.hide();
    try {
      await authApi.changePassword(v.current, v.newPassword);
      // the server ended the website session too: start a new one
      if (email) webSession.create(email, v.newPassword);
      toast.success('Password changed. Other devices are signed out.');
      navigation.goBack();
    } catch (e) {
      const message = getErrorMessage(e);
      const code = errorCode(e);
      if (code === 'istc_wrong_password')
        form.setError('current', { message });
      else if (code === 'istc_weak_password' || code === 'istc_same_password')
        form.setError('newPassword', { message });
      else if (
        !(e instanceof ApiError) ||
        e.kind === 'network' ||
        e.kind === 'timeout' ||
        e.kind === 'server'
      )
        toast.error(message, { icon: WifiOff, placement: 'bottom' });
      else form.setError('root', { message });
    }
  });

  return (
    <Screen
      testID="changePassword.screen"
      header={
        <View style={styles.header}>
          <IconButton
            icon={ChevronLeft}
            size={sizes.headerButton}
            onPress={navigation.goBack}
            accessibilityLabel="Go back"
            testID="changePassword.back"
          />
          <Text variant="display" accessibilityRole="header">
            Change password
          </Text>
        </View>
      }
      contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      <Card style={styles.card}>
        <Text variant="bodyLarge" color="textSecondary">
          You stay signed in here. Other phones and browsers will need the new
          password.
        </Text>
        <Controller
          control={form.control}
          name="current"
          render={({ field }) => (
            <PasswordField
              label="Current password"
              placeholder="Your current password"
              eyeColor="textPrimary"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => newRef.current?.focus()}
              editable={!isSubmitting}
              error={errors.current?.message}
              testID="changePassword.current"
            />
          )}
        />
        <Controller
          control={form.control}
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
              editable={!isSubmitting}
              error={errors.newPassword?.message}
              testID="changePassword.new"
            />
          )}
        />
        <Text variant="caption" color="textSecondary">
          {PASSWORD_HINT}
        </Text>
        <Controller
          control={form.control}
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
              onSubmitEditing={() => submit()}
              editable={!isSubmitting}
              error={errors.confirm?.message}
              testID="changePassword.confirm"
            />
          )}
        />
        <FormError
          message={errors.root?.message}
          testID="changePassword.error"
        />
        <Button
          label="Change password"
          onPress={submit}
          loading={isSubmitting}
          testID="changePassword.submit"
        />
      </Card>
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  header: {
    gap: t.space.lg,
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.sm,
    paddingBottom: t.space.lg,
  },
  content: { paddingHorizontal: t.layout.screenPaddingX },
  card: { gap: t.space.lg },
}));
