import React, { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Link } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, Card, Chip, FadeIn, Text } from '@ui';
import type { Session } from '../../api/auth.mappers';
import { SetupSteps, type SetupStep } from '../../components/SetupSteps';
import type { AccessSummary } from '../../models/auth.types';
import { exchangeSsoToken, finishSso } from '../../store/auth.thunks';

/** Pause between the setup steps, so each one can be read (prototype: 650 ms). */
export const STEP_MS = 650;

type AuthStack = {
  Sso: { token?: string; start?: 'today' } | undefined;
  SignIn: undefined;
};
type Props = NativeStackScreenProps<AuthStack, 'Sso'>;

type Result =
  | { kind: 'pending' }
  | { kind: 'ok'; session: Session; access: AccessSummary }
  | { kind: 'failed'; message: string };

function stepsFor(access: AccessSummary | null): SetupStep[] {
  return [
    {
      title: 'Checking your secure sign-in link',
      done: 'Verified · the link works once and expires in 60 seconds',
    },
    {
      title: 'Checking your access',
      done: access?.classLabel
        ? `Active in ${access.classLabel}`
        : 'You are eligible',
    },
    {
      title: 'Getting your Quest profile ready',
      done: 'Linked to your LMS account',
    },
    {
      title: 'Loading your skills',
      done: `${access?.skillCount ?? 0} ${
        access?.skillCount === 1 ? 'skill' : 'skills'
      } to learn`,
    },
  ];
}

/**
 * Opened by the LMS "IST Quest" link (istquest://sso?token=…), prototype
 * `welcome`: signs in without a password, shows each setup step, then a Start
 * button. A blocked student goes straight to AccessBlocked.
 */
export function SsoScreen({ route }: Props) {
  const styles = useStyles();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Props['navigation']>();
  const token = route.params?.token ?? '';
  const [result, setResult] = useState<Result>({ kind: 'pending' });
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    let alive = true;
    dispatch(exchangeSsoToken(token)).then(action => {
      if (!alive) return;
      if (exchangeSsoToken.fulfilled.match(action)) {
        setResult({ kind: 'ok', ...action.payload });
      } else {
        setResult({
          kind: 'failed',
          message: action.payload ?? 'Something went wrong. Please try again.',
        });
      }
    });
    return () => {
      alive = false;
    };
  }, [dispatch, token]);

  const steps = stepsFor(result.kind === 'ok' ? result.access : null);
  const blocked = result.kind === 'ok' && result.access.status !== 'active';

  // the link is checked → reveal the remaining steps one by one
  useEffect(() => {
    if (result.kind !== 'ok') return;
    if (blocked) {
      dispatch(finishSso({ session: result.session, access: result.access }));
      return;
    }
    if (completed >= steps.length) return;
    const timer = setTimeout(() => setCompleted(c => c + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [result, blocked, completed, steps.length, dispatch]);

  // Dev builds only: istquest://sso?token=…&start=today starts
  // without a tap, so screenshot / QA scripts can sign in from the CLI.
  const autoStart = __DEV__ ? route.params?.start : undefined;
  useEffect(() => {
    if (!autoStart || result.kind !== 'ok' || blocked) return;
    if (completed < steps.length) return;
    dispatch(finishSso({ session: result.session, access: result.access }));
  }, [autoStart, result, blocked, completed, steps.length, dispatch]);

  const start = () => {
    if (result.kind !== 'ok') return;
    dispatch(finishSso({ session: result.session, access: result.access }));
  };

  const firstName =
    result.kind === 'ok' ? result.session.user.name.split(' ')[0] : '';

  return (
    <SafeAreaView
      style={styles.safe}
      edges={['top', 'bottom']}
      testID="sso.screen"
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.tagRow}>
            <Chip label="Opened from IST LMS" tone="secondary" icon={Link} />
            <Text variant="caption" color="textSecondary">
              No new account or password
            </Text>
          </View>
          <Text
            variant="display"
            style={styles.title}
            accessibilityRole="header"
          >
            {firstName
              ? `Welcome to IST Quest, ${firstName}`
              : 'Welcome to IST Quest'}
          </Text>
          <Text variant="bodyLarge" color="textSecondary" style={styles.intro}>
            You came in through the IST Quest link in your LMS, so we can sign
            you in safely without a password.
          </Text>

          {result.kind === 'failed' ? (
            <FadeIn style={styles.failed}>
              <Text variant="bodyLarge" color="dangerText" testID="sso.error">
                {result.message}
              </Text>
              <Button
                label="Sign in with LMS username and password"
                onPress={() => navigation.replace('SignIn')}
                testID="sso.useSignIn"
              />
            </FadeIn>
          ) : (
            <SetupSteps
              steps={steps}
              completed={completed}
              testID="sso.steps"
            />
          )}

          {result.kind === 'ok' && !blocked && completed >= steps.length ? (
            <FadeIn style={styles.choices}>
              <View style={styles.choicesHead}>
                <Text variant="headline">You're all set</Text>
                <Text variant="body" color="textSecondary">
                  See today's plan and start practising right away.
                </Text>
              </View>
              <Button label="Start" onPress={start} testID="sso.start" />
            </FadeIn>
          ) : null}

          <Text variant="caption" color="textSecondary" style={styles.fallback}>
            Link not working?{' '}
            <Text
              variant="captionStrong"
              color="secondary"
              onPress={() => navigation.replace('SignIn')}
              accessibilityRole="link"
              testID="sso.signInLink"
            >
              Sign in with your LMS username and password
            </Text>
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: t.layout.screenPaddingX,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: t.space.sm,
    rowGap: 10,
  },
  // h1: 16 above, 6 below; intro 10 above the steps
  title: { marginTop: t.space.lg, marginBottom: 6 },
  intro: { marginBottom: 10 },
  failed: { gap: t.space.lg, marginTop: t.space.sm },
  choices: { gap: 14, marginTop: 18 },
  choicesHead: { gap: 6 },
  fallback: { marginTop: t.space.lg },
}));
