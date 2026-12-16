import React from 'react';
import { Lock, TriangleAlert } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { LMS_PAGES, openLms } from '@services/links/openLms';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, toast, Touchable } from '@ui';
import { authApi } from '../../api/auth.api';
import type { AccessRequestInfo } from '../../models/auth.types';
import { selectAccess, selectAccessMessage } from '../../store/auth.selectors';
import { refreshAccess, signOut } from '../../store/auth.thunks';

/**
 * Signed in, but Quest isn't open for this student (prototype `inelig` /
 * `suspended`). Progress, XP and drafts are kept.
 */
export function AccessBlockedScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const access = useAppSelector(selectAccess);
  const serverMessage = useAppSelector(selectAccessMessage);
  const [checking, setChecking] = React.useState(false);
  const paused = access === 'suspended';
  // The campus-office request (best effort: the button still works without it).
  const request = useAsyncData<AccessRequestInfo | null>(() =>
    authApi.accessRequest().catch(() => null),
  );
  const [asking, setAsking] = React.useState(false);

  const checkAgain = async () => {
    setChecking(true);
    const result = await dispatch(refreshAccess());
    setChecking(false);
    if (refreshAccess.fulfilled.match(result) && result.payload !== 'active') {
      toast.neutral('Quest is not open for your class yet', {
        placement: 'bottom',
      });
    } else if (refreshAccess.rejected.match(result)) {
      toast.error(result.payload ?? "Couldn't check. Try again.", {
        placement: 'bottom',
      });
    }
  };

  /** POST /quest/access/request (asking twice returns the pending one). */
  const contactOffice = async () => {
    if (asking) return;
    setAsking(true);
    try {
      const next = await authApi.requestAccess();
      request.setData(() => next);
      toast.success(
        paused
          ? 'Your campus office has been notified'
          : 'Request sent to your campus office',
        { placement: 'bottom' },
      );
    } catch (e) {
      toast.error(getErrorMessage(e), { placement: 'bottom' });
    } finally {
      setAsking(false);
    }
  };
  const r = request.data;
  const pending = r?.status === 'pending';
  // Hidden only when the server says a new request isn't allowed (declined
  // and waiting, or access already open); shown while the state is unknown.
  const showAsk = !r || r.canRequest || pending;
  let requestLine: string | null = null;
  if (pending)
    requestLine = `${r.sentLabel}. Your campus office will reply here and by notification.`;
  else if (r?.status === 'declined')
    requestLine = [
      'Your campus office declined the last request',
      r.decisionNote
        ? `: ${r.decisionNote}${/[.!?]$/.test(r.decisionNote) ? '' : '.'}`
        : '.',
      r.askAgainOn && !r.canRequest
        ? ` You can ask again on ${r.askAgainOn}.`
        : '',
    ].join('');

  return (
    <SafeAreaView
      style={styles.safe}
      edges={['top', 'bottom']}
      testID="blocked.screen"
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View
            style={[
              styles.icon,
              {
                backgroundColor: paused
                  ? colors.dangerSoft
                  : colors.warningSoft,
              },
            ]}
          >
            {paused ? (
              <TriangleAlert size={26} color={colors.danger} />
            ) : (
              <Lock size={26} color={colors.warningText} />
            )}
          </View>
          <Text
            variant="display"
            align="center"
            style={styles.title}
            accessibilityRole="header"
          >
            {paused
              ? 'Your Quest access is paused'
              : "Quest isn't open for your class yet"}
          </Text>
          <Text
            variant="bodyLarge"
            color="textSecondary"
            align="center"
            style={styles.text}
          >
            {serverMessage
              ? serverMessage
              : paused
              ? 'Your campus has paused access on your account. Your progress, XP and drafts are safe and will be here when access is restored.'
              : 'Quest is available to students who are active in an IST class that has Quest turned on. If you joined or changed class in the last 24 hours, your access may still be updating.'}
          </Text>
          {requestLine ? (
            <Text
              variant="body"
              color="textSecondary"
              align="center"
              style={styles.text}
              testID="blocked.request"
            >
              {requestLine}
            </Text>
          ) : null}
          <View style={styles.actions}>
            {paused ? (
              <Button
                label="Back to IST LMS"
                variant="outline"
                onPress={() => openLms(LMS_PAGES.home)}
                testID="blocked.lms"
              />
            ) : (
              <Button
                label="Check again"
                variant="outline"
                onPress={checkAgain}
                loading={checking}
                testID="blocked.checkAgain"
              />
            )}
            {showAsk ? (
              <Button
                label={
                  pending
                    ? 'Request sent'
                    : paused
                    ? 'Contact my campus office'
                    : 'Ask my campus office'
                }
                variant="primaryOutline"
                onPress={contactOffice}
                loading={asking}
                disabled={pending}
                testID="blocked.contactOffice"
              />
            ) : null}
          </View>
        </Card>
        <Touchable
          onPress={() => dispatch(signOut())}
          accessibilityRole="button"
          style={styles.signOut}
          testID="blocked.signOut"
        >
          <Text variant="button" color="textSecondary" align="center">
            Sign out
          </Text>
        </Touchable>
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
    gap: t.space.lg,
  },
  // prototype .card.pad.empty: centred (card padding = @ui Card default)
  card: { alignItems: 'center' },
  // .ico: 60 round soft disc
  icon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginTop: t.space.lg, marginBottom: t.space.sm },
  text: { marginBottom: 18 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  signOut: { paddingVertical: t.space.md },
}));
