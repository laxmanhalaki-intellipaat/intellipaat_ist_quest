import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Lightbulb,
  LogOut,
  MessageSquare,
  MoreVertical,
  Play,
  RefreshCw,
} from 'lucide-react-native';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  BackLink,
  ErrorState,
  Skeleton,
  Text,
  Touchable,
  useDevScroll,
} from '@ui';
import { CodeEditor } from '../../components/CodeEditor';
import { CodeKeyBar } from '../../components/CodeKeyBar';
import { LabMenu } from '../../components/LabMenu';
import { LabModal } from '../../components/LabModal';
import { OutputPanel } from '../../components/OutputPanel';
import { ProblemPane } from '../../components/ProblemPane';
import { Btn, XButton } from '../../components/Proto';
import { useCodeLab } from '../../hooks/useCodeLab';
import { FILE_NAME } from '../../utils/languages';
import { autoIndent, insertAt, TAB } from '../../utils/pythonSyntax';
import { ReadOnlyLab } from './ReadOnlyLab';

type Selection = { start: number; end: number };

/**
 * Code Lab (prototype `lab`, phone layout): the question on top, then the
 * editor bar (file · language · Run · Submit · Exit · More), the editor and the
 * Input / Output / Error panel; the mode pill floats at the bottom.
 */
export function CodeLabScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  // edges={['top']} below: the bottom inset is applied by hand so the
  // editor scrolls behind the system nav bar but the pill sits above it
  const { bottom: bottomInset } = useSafeAreaInsets();
  const devScroll = useDevScroll();
  const lab = useCodeLab();
  const [menu, setMenu] = useState<'more' | 'lang' | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [forcedSel, setForcedSel] = useState<Selection | undefined>();
  const sel = useRef<Selection>({ start: 0, end: 0 });
  const scroll = useRef<ScrollViewInstance>(null);
  const hintsY = useRef(0);

  const p = lab.problem;

  const showHints = () => {
    setMenu(null);
    if (lab.hintsOff) return;
    lab.showHint(1);
    scroll.current?.scrollTo({ y: hintsY.current, animated: true });
  };

  const onChangeText = (next: string) => {
    const indented =
      lab.language === 'python' ? autoIndent(lab.code, next) : null;
    if (indented) {
      lab.setCode(indented.text);
      setForcedSel({ start: indented.cursor, end: indented.cursor });
    } else {
      lab.setCode(next);
    }
  };

  const onKey = (key: string) => {
    const r = insertAt(lab.code, sel.current, key === 'Tab' ? TAB : key);
    lab.setCode(r.text);
    setForcedSel({ start: r.cursor, end: r.cursor });
  };

  if (lab.loading || lab.failed || !p) {
    return (
      <SafeAreaView style={styles.safe} testID="codelab.screen">
        <View style={styles.lpPad}>
          {/* no swipe back here, so iPhones need a way out */}
          <BackLink label="Back" onPress={lab.leave} testID="codelab.back" />
          {lab.loading ? (
            <View style={styles.gap} testID="codelab.loading">
              <Skeleton width="70%" height={32} />
              <Skeleton width={240} height={22} radius={11} />
              <Skeleton height={140} radius={12} />
              <Skeleton height={180} radius={12} />
            </View>
          ) : (
            <ErrorState
              title="Couldn't open this problem"
              message={lab.loadError ?? 'Check your connection and try again.'}
              onRetry={lab.retry}
              testID="codelab.error"
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  // coding is off on the phone: read the problem, solve it on the web
  if (lab.readOnly) return <ReadOnlyLab lab={lab} />;

  const moreItems = [
    ...(lab.hintsOff
      ? []
      : [
          {
            key: 'hints',
            label: 'Show hints',
            icon: Lightbulb,
            onPress: showHints,
          },
        ]),
    ...(lab.contest
      ? []
      : [
          {
            key: 'ask',
            label: 'Ask Neha',
            icon: MessageSquare,
            onPress: () => {
              setMenu(null);
              lab.askMentor();
            },
          },
        ]),
    {
      key: 'history',
      label: 'My submissions',
      icon: Clock,
      onPress: () => {
        setMenu(null);
        setHistoryOpen(true);
      },
    },
    {
      key: 'reset',
      label: 'Start over',
      icon: RefreshCw,
      onPress: () => {
        setMenu(null);
        lab.startOver();
      },
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="codelab.screen">
      <ScrollView
        ref={scroll}
        {...devScroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 72 + bottomInset },
        ]}
      >
        <ProblemPane
          problem={p}
          mode={lab.mode}
          hintsOff={lab.hintsOff}
          hints={lab.hints}
          onShowHint={lab.showHint}
          onAsk={lab.askMentor}
          onHintsLayout={y => (hintsY.current = y)}
        />

        <View style={styles.rbar}>
          <View style={styles.ftab}>
            <View style={styles.fdot} />
            <Text style={styles.ftabText}>{FILE_NAME[lab.language]}</Text>
          </View>
          <View style={styles.rel}>
            <Touchable
              onPress={() => setMenu(m => (m === 'lang' ? null : 'lang'))}
              disabled={p.languages.length < 2}
              accessibilityRole="button"
              accessibilityLabel="Language"
              accessibilityValue={{ text: lab.languageLabel(lab.language) }}
              style={[styles.lsel, p.languages.length < 2 && styles.lselOff]}
              testID="codelab.language"
            >
              <Text style={styles.lselText}>
                {lab.languageLabel(lab.language)}
              </Text>
              <ChevronDown size={14} color={colors.textPrimary} />
            </Touchable>
            {menu === 'lang' ? (
              <LabMenu
                style={styles.langMenu}
                items={p.languages.map(l => ({
                  key: l,
                  label: lab.languageLabel(l),
                  icon: l === lab.language ? Check : undefined,
                  selected: l === lab.language,
                  onPress: () => {
                    lab.setLanguage(l);
                    setMenu(null);
                  },
                }))}
                testID="codelab.languages"
              />
            ) : null}
          </View>
          <View style={styles.flex} />
          <Btn
            label="Run"
            icon={Play}
            iconSize={14}
            onPress={lab.run}
            style={styles.mb8}
            testID="codelab.run"
          />
          <Btn
            label={lab.busy ? 'Checking' : 'Submit'}
            variant="p"
            loading={lab.busy}
            onPress={lab.submit}
            style={styles.mb8}
            testID="codelab.submit"
          />
          <Btn
            label="Exit"
            icon={LogOut}
            onPress={lab.requestExit}
            style={styles.mb8}
            testID="codelab.exit"
          />
          <View style={[styles.rel, styles.mb8]}>
            <XButton
              icon={MoreVertical}
              label="More options"
              onPress={() => setMenu(m => (m === 'more' ? null : 'more'))}
              testID="codelab.more"
            />
            {menu === 'more' ? (
              <LabMenu
                style={styles.moreMenu}
                items={moreItems}
                testID="codelab.menu"
              />
            ) : null}
          </View>
        </View>

        <View style={styles.lc}>
          <CodeEditor
            code={lab.code}
            selection={forcedSel}
            highlight={lab.language === 'python'}
            onChangeText={onChangeText}
            onFocus={() => setEditing(true)}
            onBlur={() => setEditing(false)}
            onSelectionChange={s => {
              sel.current = s;
              if (forcedSel) setForcedSel(undefined);
            }}
          />
        </View>
        {/* quick keys only while typing: the prototype has none at rest */}
        {editing ? <CodeKeyBar onKey={onKey} /> : null}

        <OutputPanel
          tab={lab.bottomTab}
          onTab={lab.setBottomTab}
          onClear={lab.clearPanel}
          output={lab.output}
          error={lab.error}
          contest={lab.contest}
          customInput={lab.customInput}
          onCustomInput={lab.setCustomInput}
          useCustom={lab.useCustom}
          onUseCustom={lab.setUseCustom}
          onShowHint={showHints}
          onAsk={lab.askMentor}
          onNext={lab.nextProblem}
          onExit={lab.requestExit}
        />
      </ScrollView>

      <View
        style={[styles.mpillWrap, { bottom: 16 + bottomInset }]}
        pointerEvents="none"
      >
        <View style={styles.mpill}>
          <Text style={styles.mpillText} testID="codelab.mode">
            {lab.modeLabel}
          </Text>
        </View>
      </View>

      <LabModal
        visible={lab.exitOpen}
        title="Exit the coding platform?"
        onClose={lab.cancelExit}
        testID="codelab.exitDialog"
      >
        <Text style={[styles.mut, styles.mt8]}>{lab.exit.message}</Text>
        {lab.exit.note ? (
          <Text style={[styles.xsMut, styles.mt6]}>{lab.exit.note}</Text>
        ) : null}
        <View style={styles.dialogActions}>
          <Button
            label="Stay"
            variant="outline"
            onPress={lab.cancelExit}
            testID="codelab.stay"
          />
          <Button label="Exit" onPress={lab.leave} testID="codelab.leave" />
        </View>
      </LabModal>

      <LabModal
        visible={historyOpen}
        title="My submissions"
        closeButton
        onClose={() => setHistoryOpen(false)}
        testID="codelab.history"
      >
        <View style={styles.list}>
          {p.submissions.map((s, i) => (
            <View
              key={s.id}
              style={[
                styles.lrow,
                i < p.submissions.length - 1 && styles.lrowLine,
              ]}
              testID={`codelab.submission.${i}`}
            >
              <Text
                style={[styles.verdict, s.accepted ? styles.ok : styles.no]}
              >
                {s.accepted ? 'Accepted' : 'Not accepted'}
              </Text>
              <Text style={styles.xsMut}>
                {`${lab.languageLabel(s.language).split(' ')[0]} · ${s.when}`}
              </Text>
            </View>
          ))}
        </View>
        <Text style={[styles.xsMut, styles.mt14]}>
          Only you can see your code.
        </Text>
      </LabModal>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.surface },
  scrollContent: { paddingBottom: 72 },
  lpPad: { padding: 24, gap: 16 },
  gap: { gap: 16 },
  flex: { flex: 1 },
  rel: { position: 'relative', zIndex: 20 },
  mb8: { marginBottom: 8 },
  rbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
    zIndex: 10,
  },
  ftab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 2,
    borderBottomColor: t.colors.secondary,
  },
  fdot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.secondary,
  },
  ftabText: {
    ...t.typography.tab,
    color: t.colors.textPrimary,
  },
  lsel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    justifyContent: 'space-between',
    width: 161,
    height: 34,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 8,
    backgroundColor: t.colors.surface,
    marginBottom: 8,
  },
  lselOff: { opacity: 0.6 },
  lselText: { ...t.typography.body, color: t.colors.textPrimary },
  langMenu: { left: 0, top: 40 },
  moreMenu: { right: 0, top: 46 },
  lc: { height: 360, backgroundColor: t.colors.surface },
  mpillWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    alignItems: 'center',
  },
  mpill: {
    backgroundColor: t.colors.secondary,
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 16,
  },
  mpillText: {
    ...t.typography.captionStrong,
    color: t.colors.onSecondary,
    textAlign: 'center',
  },
  mut: { ...t.typography.body, color: t.colors.textSecondary },
  xsMut: { ...t.typography.caption, color: t.colors.textSecondary },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt14: { marginTop: 14 },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  list: { marginTop: 10 },
  lrow: { paddingVertical: 14, paddingHorizontal: 4 },
  lrowLine: { borderBottomWidth: 1, borderBottomColor: t.colors.border },
  verdict: { ...t.typography.bodyStrong },
  ok: { color: t.colors.success },
  no: { color: t.colors.danger },
}));
