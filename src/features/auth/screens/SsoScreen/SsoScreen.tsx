import React, { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Link } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, Card, Chip, FadeIn, Text, Touchable } from '@ui';
import type { Session } from '../../api/auth.mappers';
import { SetupSteps, type SetupStep } from '../../components/SetupSteps';
import type { AccessSummary, StartChoice } from '../../models/auth.types';
import { exchangeSsoToken, finishSso } from '../../store/auth.thunks';

/** Pause between the setup steps, so each one can be read (prototype: 650 ms). */
export const STEP_MS = 650;

type AuthStack = {
  Sso: { token?: string; start?: StartChoice } | undefined;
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
      title: 'Loading your goals',
      done: `${access?.goalCount ?? 0} skills set by your academic team`,
    },
  ];
}

/**
 * Opened by the LMS "IST Quest" link (istquest://sso?token=…), prototype
 * `welcome`: signs in without a password, shows each setup step, then asks how
 * to start. A blocked student goes straight to AccessBlocked.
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

  // Dev builds only: istquest://sso?token=…&start=today picks the start choice
  // without a tap, so screenshot / QA scripts can sign in from the CLI.
  const autoStart = __DEV__ ? route.params?.start : undefined;
  useEffect(() => {
    if (!autoStart || result.kind !== 'ok' || blocked) return;
    if (completed < steps.length) return;
    dispatch(
      finishSso({
        session: result.session,
        access: result.access,
        startAt: autoStart,
      }),
    );
  }, [autoStart, result, blocked, completed, steps.length, dispatch]);

  const start = (startAt: StartChoice) => {
    if (result.kind !== 'ok') return;
    dispatch(
      finishSso({ session: result.session, access: result.access, startAt }),
    );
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
                <Text variant="headline">How would you like to start?</Text>
                <Text variant="body" color="textSecondary">
                  You can change this any time.
                </Text>
              </View>
              <Choice
                title="Find my level first"
                text="A 10-question check suggests where to begin. It never changes your verified level."
                tag="About 10 min"
                onPress={() => start('diagnostic')}
                testID="sso.findLevel"
              />
              <Choice
                title="Jump straight in"
                text="See today's plan and start practising right away."
                tag="Recommended"
                onPress={() => start('today')}
                testID="sso.jumpIn"
              />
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

type ChoiceProps = {
  title: string;
  text: string;
  tag: string;
  onPress: () => void;
  testID: string;
};

/** Prototype `.choice button`: bordered option, no icon (hidden on the phone). */
function Choice({ title, text, tag, onPress, testID }: ChoiceProps) {
  const styles = useStyles();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      style={styles.choice}
      testID={testID}
    >
      <Text variant="subtitle">{title}</Text>
      <Text variant="body" color="textSecondary">
        {text}
      </Text>
      <View style={styles.choiceTag}>
        <Text variant="captionStrong" color="textBody">
          {tag}
        </Text>
      </View>
    </Touchable>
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
  // .choice button: 2 pt line border, 8 gap; a card-like surface
  choice: {
    gap: t.space.sm,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    borderRadius: t.radii.lg,
    borderWidth: 2,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  // .tag (neutral): full width in the grid, 22 high
  choiceTag: {
    height: 22,
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 20,
    backgroundColor: t.colors.surfaceMuted,
  },
  fallback: { marginTop: t.space.lg },
}));
