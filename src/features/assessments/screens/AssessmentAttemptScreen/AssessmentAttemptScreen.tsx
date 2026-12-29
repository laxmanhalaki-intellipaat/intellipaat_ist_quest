import React, { useEffect, useRef, useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Flag,
  Info,
  LogOut,
} from 'lucide-react-native';
import { AppState, ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { errorCode } from '@services/api';
import { openWebApp, questAssessmentsUrl } from '@services/links/webApp';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
import {
  Card,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
  toast,
} from '@ui';
import { assessmentsApi } from '../../api/assessments.api';
import { DialogFrame } from '../../components/DialogFrame';
import {
  LevelCheckQuestion,
  type SaveState,
} from '../../components/LevelCheckQuestion';
import { PButton, SegmentTabs, useProto } from '../../components/proto';
import { useNow } from '../../hooks/useNow';
import { selectAttempt } from '../../store/assessments.selectors';
import {
  answerChosen,
  attemptLoaded,
  appSwitched,
  attemptLeft,
  attemptSubmitted,
  flagToggled,
  questionShown,
  welcomeDismissed,
} from '../../store/assessments.slice';
import {
  formatClock,
  secondsLeft,
  sectionIndexOf,
  summarize,
} from '../../utils/attempt';

/** Mirrors RootStackParamList['AssessmentAttempt'] (features don't import from app/). */
type Route = RouteProp<
  Record<'AssessmentAttempt', { assessmentId: string; diagnostic?: boolean }>,
  'AssessmentAttempt'
>;

/** Full-screen timed paper (prototype `attempt`): autosaves every answer and resumes where you left off. "Find my level" (`diagnostic`) has its own question layout. */
export function AssessmentAttemptScreen() {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { assessmentId: id, diagnostic = false } = useRoute<Route>().params;
  const dispatch = useAppDispatch();
  const attempt = useAppSelector(selectAttempt(id));
  const attemptId = attempt?.attemptId ?? null;
  // The server has the paper, the saved answers and the end time.
  const paper = useAsyncData(
    () =>
      attemptId != null
        ? assessmentsApi.attempt(id, attemptId)
        : Promise.resolve(null),
    [id, attemptId],
  );
  const running = attempt != null && attempt.submittedAt == null;
  const now = useNow(running);
  const left = attempt ? secondsLeft(attempt.endsAt, now) : 0;

  const [confirmExit, setConfirmExit] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const leaving = useRef(false);
  /** per question: whether the chosen answer reached the server */
  const [saves, setSaves] = useState<Record<number, SaveState>>({});

  // Keep the timer, answers saved on another device and the submitted state
  // in step with the server.
  const loaded = paper.data;
  useEffect(() => {
    if (!loaded) return;
    dispatch(
      attemptLoaded({
        id,
        attemptId: loaded.attemptId,
        endsAt: loaded.endsAt,
        answers: loaded.answers,
        submitted: loaded.submitted,
        now: Date.now(),
      }),
    );
  }, [loaded, id, dispatch]);

  // App sent to the background while the timer runs: noted for a person to review.
  useEffect(() => {
    if (!running) return;
    let away = false;
    const sub = AppState.addEventListener('change', s => {
      if (s === 'background') {
        away = true;
        dispatch(appSwitched({ id }));
      } else if (s === 'active' && away) {
        away = false;
        if (diagnostic) return;
        toast.neutral(
          'Tab switch noted. A person reviews it; it never fails you on its own',
          { placement: 'bottom' },
        );
      }
    });
    return () => sub.remove();
  }, [running, id, dispatch, diagnostic]);

  // Hardware back / swipe while running → same "Leave the assessment?" dialog.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', e => {
        if (!running || leaving.current) return;
        e.preventDefault();
        setConfirmExit(true);
      }),
    [navigation, running],
  );

  const submit = async (timedOut: boolean) => {
    if (!attempt || submitting) return;
    setSubmitting(true);
    try {
      try {
        await assessmentsApi.submit(
          attempt.attemptId,
          paper.data?.paper ?? null,
          attempt.answers,
        );
      } catch (e) {
        // Time ran out on the server: it submitted the saved answers itself.
        if (errorCode(e) !== 'qst_attempt_closed') throw e;
      }
      dispatch(attemptSubmitted({ id, now: Date.now(), timedOut }));
      setConfirmFinish(false);
      if (timedOut)
        toast.warning('Time is up. Your saved answers were submitted', {
          placement: 'bottom',
        });
    } catch {
      toast.error("Couldn't submit. Your answers are saved, try again", {
        placement: 'bottom',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Time ran out (also while away): submit what was saved.
  const timeUp = running && left === 0;
  useEffect(() => {
    if (timeUp) submit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp]);

  const leave = () => {
    leaving.current = true;
    if (running) dispatch(attemptLeft({ id }));
    setConfirmExit(false);
    navigation.goBack();
  };

  const toAssessments = (tab?: 'completed') => {
    leaving.current = true;
    // back to the list this paper was opened from, not a second copy of it
    navigation.navigate('Assessments', tab ? { tab } : undefined, {
      pop: true,
    });
  };

  const exitDialog = (
    <DialogFrame
      visible={confirmExit}
      onClose={() => setConfirmExit(false)}
      testID="attempt.exitDialog"
    >
      <View style={styles.exitPad}>
        <Text variant="headline" style={styles.mb8}>
          {diagnostic ? 'Leave the level check?' : 'Leave the assessment?'}
        </Text>
        <Text variant="bodyLarge" color="textSecondary" style={styles.exitText}>
          Your answers are saved, but the timer keeps running while you are
          away. You can come back and continue before time runs out.
        </Text>
        <View style={styles.dialogActions}>
          <PButton
            label="Stay"
            onPress={() => setConfirmExit(false)}
            testID="attempt.exitDialog.cancel"
          />
          <PButton
            label="Leave"
            variant="p"
            onPress={leave}
            testID="attempt.exitDialog.confirm"
          />
        </View>
      </View>
    </DialogFrame>
  );

  if (!attempt) {
    return (
      <Screen
        edges={['top', 'bottom']}
        contentStyle={styles.center}
        testID="attempt.screen"
      >
        <EmptyState
          icon={Info}
          title="This assessment hasn't started"
          message="Start it from Learn → Assessments, after reading the rules."
        />
        <PButton
          label="Go to Assessments"
          variant="p"
          style={styles.centerSelf}
          onPress={() => toAssessments()}
          testID="attempt.toAssessments"
        />
      </Screen>
    );
  }

  if (attempt.submittedAt != null) {
    const total = paper.data?.paper.questions.length ?? 0;
    const { answered } = summarize(total, attempt.answers, attempt.flags);
    const n = attempt.appSwitches;
    return (
      <Screen
        edges={['top', 'bottom']}
        contentStyle={styles.center}
        testID="attempt.submitted"
      >
        <Card style={[p.card, styles.done]}>
          <View style={styles.doneIcon}>
            <Check size={30} color={colors.success} />
          </View>
          <Text variant="display" style={styles.h1}>
            Submitted
          </Text>
          <Text
            variant="bodyLarge"
            color="textSecondary"
            style={styles.doneText}
            testID="attempt.submitted.summary"
          >
            {total > 0 ? `You answered ${answered} of ${total}. ` : ''}
            {diagnostic
              ? 'Your suggested starting levels show in Find my level. They never change a verified level.'
              : "Your faculty releases the result, and you'll get a notification."}
          </Text>
          {n > 0 && !diagnostic ? (
            <Text
              variant="caption"
              color="textSecondary"
              style={styles.centerText}
              testID="attempt.submitted.switches"
            >
              We noted {n} tab switch{n === 1 ? '' : 'es'}. A person reviews
              these; nothing is decided automatically.
            </Text>
          ) : null}
          <View style={styles.doneActions}>
            <PButton
              label="Back to Today"
              variant="p"
              onPress={() => {
                leaving.current = true;
                navigation.navigate(
                  'Main',
                  { screen: 'TodayTab' },
                  { pop: true },
                );
              }}
              testID="attempt.submitted.today"
            />
            {diagnostic ? (
              <PButton
                label="See my suggested levels"
                onPress={() => {
                  leaving.current = true;
                  navigation.navigate('Diagnostic', undefined, { pop: true });
                }}
                testID="attempt.submitted.levels"
              />
            ) : (
              <PButton
                label="See completed"
                onPress={() => toAssessments('completed')}
                testID="attempt.submitted.completed"
              />
            )}
          </View>
        </Card>
      </Screen>
    );
  }

  if (paper.loading && !paper.data) {
    return (
      <Screen
        edges={['top', 'bottom']}
        contentStyle={styles.content}
        testID="attempt.loading"
      >
        <Skeleton height={70} radius={10} />
        <Skeleton height={420} radius={10} />
        <Skeleton height={220} radius={10} />
      </Screen>
    );
  }
  if (paper.failed || !paper.data) {
    return (
      <Screen
        edges={['top', 'bottom']}
        contentStyle={styles.center}
        testID="attempt.error"
      >
        <ErrorState
          title="Couldn't load the paper"
          message="Your answers and timer are safe. Try again."
          onRetry={paper.retry}
        />
        <PButton
          label="Exit"
          icon={LogOut}
          style={styles.centerSelf}
          onPress={() => setConfirmExit(true)}
        />
        {exitDialog}
      </Screen>
    );
  }

  const pp = paper.data.paper;
  const total = pp.questions.length;
  const index = Math.min(attempt.index, total - 1);
  const q = pp.questions[index];
  const sec = pp.sections[sectionIndexOf(index, pp.sections)];
  const chosen = attempt.answers[index];
  const flagged = !!attempt.flags[index];
  const sum = summarize(total, attempt.answers, attempt.flags);
  const go = (i: number) =>
    dispatch(questionShown({ id, index: Math.max(0, Math.min(total - 1, i)) }));

  /** Picks an option and autosaves it. A failed save is sent again on submit. */
  const choose = (option: number) => {
    const mark = (state: SaveState) =>
      setSaves(x => ({ ...x, [index]: state }));
    dispatch(answerChosen({ id, index, option }));
    mark('saving');
    assessmentsApi
      .saveAnswer(attempt.attemptId, q, option)
      .then(() => mark('saved'))
      .catch((e: unknown) => {
        mark('failed');
        if (errorCode(e) === 'qst_attempt_closed') {
          dispatch(attemptSubmitted({ id, now: Date.now(), timedOut: true }));
          toast.warning('Time is up. Your saved answers were submitted', {
            placement: 'bottom',
          });
          return;
        }
        toast.warning("Answer not saved yet. It's sent again when you submit", {
          placement: 'bottom',
        });
      });
  };

  const welcome = attempt.away ? (
    <View style={[p.help, p.helpGr]} testID="attempt.welcome">
      <Text variant="bodyLarge" style={p.sp}>
        <Text variant="bodyStrong">Welcome back.</Text> Your timer kept running
        and your paper and answers are exactly as you left them.
      </Text>
      <PButton
        label="OK"
        variant="t"
        small
        onPress={() => dispatch(welcomeDismissed({ id }))}
        testID="attempt.welcome.ok"
      />
    </View>
  ) : null;
  const webOnly = q.answerable ? null : (
    <View style={[p.help, p.helpAm]} testID="attempt.webOnly">
      <Text variant="body" style={p.sp}>
        This type of question can't be answered in the app. Answer it on the web
        before time runs out.
      </Text>
      <PButton
        label="Open on the web"
        icon={ExternalLink}
        variant="t"
        small
        onPress={async () => {
          if (!(await openWebApp(questAssessmentsUrl())))
            toast.error("Couldn't open the browser", {
              placement: 'bottom',
            });
        }}
        testID="attempt.webOnly.open"
      />
    </View>
  );
  const finishDialog = (
    <DialogFrame
      visible={confirmFinish}
      onClose={() => setConfirmFinish(false)}
      testID="attempt.finishDialog"
    >
      <View style={styles.finishPad}>
        <Text variant="headline">Submit your answers?</Text>
        <View style={styles.counts}>
          {[
            { label: 'Answered', value: sum.answered, color: colors.success },
            {
              label: 'Not answered',
              value: sum.unanswered,
              color: colors.danger,
            },
            { label: 'Flagged', value: sum.flagged, color: colors.primary },
          ].map(c => (
            <View key={c.label} style={[p.inner, styles.count]}>
              <Text
                variant="stat"
                style={[styles.countValue, { color: c.color }]}
              >
                {c.value}
              </Text>
              <Text variant="caption" color="textSecondary">
                {c.label}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="bodyLarge" color="textSecondary">
          {sum.unanswered ? 'Unanswered questions score zero. ' : ''}You can't
          change answers after submitting.
        </Text>
        <View style={styles.dialogActions}>
          <PButton
            label="Keep working"
            onPress={() => setConfirmFinish(false)}
            testID="attempt.finishDialog.cancel"
          />
          <PButton
            label="Submit"
            variant="p"
            loading={submitting}
            onPress={() => submit(false)}
            testID="attempt.finishDialog.confirm"
          />
        </View>
      </View>
    </DialogFrame>
  );

  if (diagnostic) {
    const states = Object.values(saves);
    return (
      <LevelCheckQuestion
        question={q}
        index={index}
        total={total}
        chosen={chosen}
        timeLeft={formatClock(left)}
        saveState={
          states.includes('failed')
            ? 'failed'
            : states.includes('saving')
            ? 'saving'
            : 'saved'
        }
        onChoose={choose}
        onBack={() => go(index - 1)}
        onNext={() => go(index + 1)}
        onFinish={() => setConfirmFinish(true)}
        onExit={() => setConfirmExit(true)}
        notice={welcome}
        webOnly={webOnly}
      >
        {finishDialog}
        {exitDialog}
      </LevelCheckQuestion>
    );
  }

  return (
    <Screen
      edges={['top']}
      contentStyle={styles.content}
      testID="attempt.screen"
      header={
        <View style={styles.bar}>
          <View style={styles.barTitle}>
            <Text variant="cardTitle" numberOfLines={1}>
              {pp.title}
            </Text>
            <Text
              variant="caption"
              color="textSecondary"
              testID="attempt.position"
            >
              Section {sec.letter}: {sec.name} · question {index - sec.from + 1}{' '}
              of {sec.to - sec.from}
            </Text>
          </View>
          <View
            style={styles.pill}
            accessibilityLabel={`Time left ${formatClock(left)}`}
          >
            <Clock size={16} color={colors.textPrimary} />
            <Text variant="bodyStrong" testID="attempt.timer">
              {formatClock(left)}
            </Text>
          </View>
          <PButton
            label="Exit"
            icon={LogOut}
            style={styles.exitb}
            onPress={() => setConfirmExit(true)}
            testID="attempt.exit"
          />
        </View>
      }
    >
      <View style={styles.devWrap}>
        {welcome}

        <Card style={p.card} testID={`attempt.q.${index}`}>
          <View style={styles.tabs}>
            <SegmentTabs
              tabs={pp.sections.map(s => ({
                key: s.letter,
                label: `${s.letter} · ${s.name} (${s.to - s.from})`,
              }))}
              active={sec.letter}
              onChange={letter => {
                const s = pp.sections.find(x => x.letter === letter);
                if (s) go(s.from);
              }}
              testID="attempt.sections"
            />
          </View>
          <Text variant="headline" style={styles.mb12}>
            {q.text}
          </Text>
          {q.code ? (
            <ScrollView
              horizontal
              style={styles.ex}
              contentContainerStyle={styles.exIn}
              testID="attempt.code"
            >
              <Text variant="caption">{q.code}</Text>
            </ScrollView>
          ) : null}
          {webOnly}
          <View style={styles.options} accessibilityRole="radiogroup">
            {q.options.map((o, oi) => {
              const on = chosen === oi;
              return (
                <Touchable
                  key={o}
                  onPress={() => (q.answerable ? choose(oi) : undefined)}
                  disabled={!q.answerable}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={o}
                  feedback="none"
                  style={[styles.optb, on && styles.optbOn]}
                  testID={`attempt.option.${oi}`}
                >
                  <View style={[styles.st, on ? styles.stOn : styles.stOff]}>
                    {on ? (
                      <Check
                        size={14}
                        color={colors.onSecondary}
                        strokeWidth={3}
                      />
                    ) : null}
                  </View>
                  <Text variant="body" style={p.sp}>
                    {o}
                  </Text>
                </Touchable>
              );
            })}
          </View>
          <View style={[p.row, styles.nav]}>
            <PButton
              label="Back"
              disabled={index === 0}
              onPress={() => go(index - 1)}
              testID="attempt.prev"
            />
            <PButton
              label={flagged ? 'Unflag' : 'Flag to review later'}
              icon={Flag}
              variant="t"
              onPress={() => dispatch(flagToggled({ id, index }))}
              testID="attempt.flag"
            />
            <View style={p.sp} />
            {index < total - 1 ? (
              <PButton
                label="Next"
                variant="s"
                trailingIcon={ArrowRight}
                onPress={() => go(index + 1)}
                testID="attempt.next"
              />
            ) : (
              <PButton
                label="Finish"
                variant="p"
                onPress={() => setConfirmFinish(true)}
                testID="attempt.finish"
              />
            )}
          </View>
        </Card>

        <Card style={p.card} testID="attempt.palette">
          <View style={[p.sec, styles.secTight]}>
            <Text variant="headline" style={p.sp}>
              Questions
            </Text>
            <Text variant="caption" color="textSecondary">
              {sum.answered} of {total} answered
            </Text>
          </View>
          {pp.sections.map(s => (
            <View key={s.letter}>
              <Text
                variant="bodyStrong"
                color="textSecondary"
                style={styles.secLabel}
              >
                Section {s.letter}
              </Text>
              <View style={styles.qp}>
                {Array.from({ length: s.to - s.from }, (_, j) => {
                  const i = s.from + j;
                  const answered = attempt.answers[i] != null;
                  const f = !!attempt.flags[i];
                  return (
                    <View
                      key={i}
                      style={[styles.qCell, i === index && styles.qCurrent]}
                    >
                      <Touchable
                        onPress={() => go(i)}
                        accessibilityRole="button"
                        accessibilityLabel={`Question ${i + 1}`}
                        accessibilityState={{ selected: i === index }}
                        feedback="none"
                        style={[
                          styles.qBtn,
                          answered && styles.qA,
                          f && styles.qF,
                        ]}
                        testID={`attempt.palette.${i}`}
                      >
                        <Text
                          variant="bodyStrong"
                          color={answered ? 'secondary' : 'textPrimary'}
                        >
                          {i + 1}
                        </Text>
                      </Touchable>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.swatch, styles.swA]} />
              <Text variant="caption" color="textSecondary">
                Answered
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.swatch, styles.swF]} />
              <Text variant="caption" color="textSecondary">
                Flagged
              </Text>
            </View>
          </View>
          <PButton
            label="Finish and submit"
            wide
            style={styles.mt14}
            onPress={() => setConfirmFinish(true)}
            testID="attempt.submit"
          />
        </Card>

        <View style={[p.help, p.helpAm]}>
          <Text variant="body" style={p.sp}>
            Switching tabs is noted. A person reviews it; it never fails you on
            its own.
          </Text>
        </View>
      </View>

      {finishDialog}
      {exitDialog}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { gap: 18, paddingTop: 18 },
  devWrap: { gap: 18 },
  center: { flexGrow: 1, justifyContent: 'center', gap: 18 },
  centerSelf: { alignSelf: 'center' },
  centerText: { textAlign: 'center' },
  mb8: { marginBottom: 8 },
  mb12: { marginBottom: 12 },
  mt14: { marginTop: 14 },
  /** `.asbar` (phone): 70 high, 12 side padding, 8 gap; logo and "Saved" hidden at this width */
  bar: {
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  barTitle: { flex: 1, minWidth: 0 },
  /** `.pill` timer */
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  exitb: { paddingHorizontal: 10, alignSelf: 'center' },
  tabs: { marginBottom: 18 },
  /** `.ex div`: soft code box */
  ex: {
    flexGrow: 0,
    borderRadius: 12,
    backgroundColor: t.colors.surfaceMuted,
    marginBottom: 10,
  },
  exIn: { paddingVertical: 10, paddingHorizontal: 12 },
  options: { marginTop: 10 },
  /** `.optb` */
  optb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  optbOn: {
    borderColor: t.colors.secondary,
    backgroundColor: t.colors.secondarySoft,
  },
  st: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stOn: { backgroundColor: t.colors.secondary },
  stOff: { borderWidth: 2, borderColor: t.colors.border },
  nav: { marginTop: 16 },
  secTight: { marginBottom: 4 },
  secLabel: { marginTop: 10, marginBottom: 6 },
  /** `.qp`: 6 columns, gap 6, square buttons */
  qp: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  qCell: { width: '14.5%', aspectRatio: 1, borderRadius: 12, padding: 1 },
  qCurrent: {
    borderWidth: 3,
    borderColor: t.colors.secondary,
    margin: -4,
    padding: 1,
    width: '14.5%',
  },
  qBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qA: {
    backgroundColor: t.colors.secondarySoft,
    borderColor: t.colors.secondary,
  },
  qF: { borderWidth: 2, borderColor: t.colors.primary },
  legend: { flexDirection: 'row', gap: 12, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 4 },
  swA: {
    backgroundColor: t.colors.secondarySoft,
    borderWidth: 1,
    borderColor: t.colors.secondary,
  },
  swF: { borderWidth: 2, borderColor: t.colors.primary },
  finishPad: { padding: 24 },
  counts: { flexDirection: 'row', gap: 10, marginVertical: 16 },
  count: { flex: 1, padding: 14, alignItems: 'center' },
  countValue: {},
  exitPad: { padding: 26 },
  exitText: { marginBottom: 20 },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  done: { alignItems: 'center' },
  doneIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.successSoft,
  },
  h1: {
    marginTop: 16,
    marginBottom: 8,
    color: t.colors.textPrimary,
  },
  doneText: { textAlign: 'center', marginBottom: 6 },
  doneActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
    flexWrap: 'wrap',
  },
}));
