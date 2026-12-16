import React, { useRef } from 'react';
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  Laptop,
  Share2,
} from 'lucide-react-native';
import { ScrollView, Share, View, type ScrollViewInstance } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { copyText } from '@services/clipboard';
import { openWebApp } from '@services/links/webApp';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, toast, Touchable } from '@ui';
import { ProblemPane } from '../../components/ProblemPane';
import type { useCodeLab } from '../../hooks/useCodeLab';

type Lab = ReturnType<typeof useCodeLab>;

/**
 * Code Lab on the phone when coding is off (featureFlags.mobileCoding): read
 * the problem, examples, released hints and your submissions; write, run and
 * submit on the IST web app ("Solve on the web").
 */
export function ReadOnlyLab({ lab }: { lab: Lab }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const p = lab.problem!;
  const url = lab.webUrl ?? '';

  const open = async () => {
    if (!(await openWebApp(url))) {
      toast.error("Couldn't open the browser. Copy the link instead.");
    }
  };
  const share = () =>
    Share.share({ message: `${p.title}: ${url}`, url }).catch(() => undefined);
  const copy = () =>
    copyText(url)
      ? toast.success('Link copied')
      : toast.error("Couldn't copy the link");

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="codelab.screen">
      {/* pinned above the scroll so it never scrolls away */}
      <Touchable
        onPress={lab.leave}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={styles.back}
        testID="codelab.back"
      >
        <ArrowLeft size={18} color={colors.textPrimary} />
        <Text variant="bodyStrong">Back</Text>
      </Touchable>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ paddingBottom: 72 + bottomInset }}
      >
        <ProblemPane
          problem={p}
          mode={lab.mode}
          hintsOff={lab.hintsOff}
          hints={lab.hints}
          onShowHint={lab.showHint}
          onAsk={lab.askMentor}
        />

        <View style={styles.pad}>
          <Card style={styles.card} testID="codelab.solveOnWeb">
            <View style={styles.headRow}>
              <View
                style={[styles.icon, { backgroundColor: colors.primarySoft }]}
              >
                <Laptop size={20} color={colors.primary} />
              </View>
              <Text variant="headline" style={styles.flex}>
                Solve this on a laptop
              </Text>
            </View>
            <Text color="textSecondary" style={styles.text}>
              {lab.mode === 'quest'
                ? 'Write, run and submit your code in IST Quest on the web. An accepted submit there keeps your streak and shows up here.'
                : 'Write, run and submit your code in IST Quest on the web. Your submissions and results show up here.'}
            </Text>
            <Button
              label="Open on the web"
              icon={ExternalLink}
              onPress={open}
              testID="codelab.openWeb"
            />
            <View style={styles.row}>
              <Button
                label="Send to myself"
                icon={Share2}
                variant="outline"
                onPress={share}
                style={styles.flex}
                testID="codelab.shareLink"
              />
              <Button
                label="Copy link"
                icon={Copy}
                variant="outline"
                onPress={copy}
                style={styles.flex}
                testID="codelab.copyLink"
              />
            </View>
          </Card>

          <Card style={styles.card} testID="codelab.history">
            <Text variant="headline">My submissions</Text>
            {p.submissions.length === 0 ? (
              <Text color="textSecondary" style={styles.text}>
                No submissions yet.
              </Text>
            ) : (
              p.submissions.map((s, i) => (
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
                  <Text variant="caption" color="textSecondary">
                    {`${lab.languageLabel(s.language).split(' ')[0]} · ${
                      s.when
                    }`}
                  </Text>
                </View>
              ))
            )}
          </Card>
        </View>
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
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.surface },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pad: { paddingHorizontal: 16, gap: 14 },
  card: { padding: 16, gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 10 },
  text: { ...t.typography.body },
  lrow: { paddingVertical: 12 },
  lrowLine: { borderBottomWidth: 1, borderBottomColor: t.colors.border },
  verdict: { ...t.typography.bodyStrong },
  ok: { color: t.colors.success },
  no: { color: t.colors.danger },
  mpillWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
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
}));
