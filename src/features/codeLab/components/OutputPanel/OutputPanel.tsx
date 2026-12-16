import React from 'react';
import { ArrowRight, Lightbulb, MessageSquare, X } from 'lucide-react-native';
import { TextInput, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Checkbox, Text, Touchable } from '@ui';
import type {
  BottomTab,
  LabOutput,
  RunResult,
  SubmitResult,
  TestCaseResult,
} from '../../models/codeLab.types';
import { percent } from '../../utils/judge';
import { Box, Btn, Lbl, ResultTable, Sumb, Tc } from '../Proto';

const TABS: { key: BottomTab; label: string }[] = [
  { key: 'input', label: 'Input' },
  { key: 'output', label: 'Output' },
  { key: 'error', label: 'Error' },
];

type Props = {
  tab: BottomTab;
  onTab: (t: BottomTab) => void;
  onClear: () => void;
  output: LabOutput | null;
  error: string | null;
  contest: boolean;
  customInput: string;
  onCustomInput: (v: string) => void;
  useCustom: boolean;
  onUseCustom: (v: boolean) => void;
  onShowHint: () => void;
  onAsk: () => void;
  onNext: () => void;
  onExit: () => void;
};

/** `.bp` — Input / Output / Error panel under the editor. */
export function OutputPanel(props: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { tab, onTab, onClear } = props;
  return (
    <View style={styles.bp} testID="codelab.panel">
      <View style={styles.btabs} accessibilityRole="tablist">
        {TABS.map(t => (
          <Touchable
            key={t.key}
            onPress={() => onTab(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.key }}
            style={[styles.btab, tab === t.key && styles.btabOn]}
            testID={`codelab.tab.${t.key}`}
          >
            <Text style={[styles.btabText, tab === t.key && styles.btabTextOn]}>
              {t.label.toUpperCase()}
            </Text>
          </Touchable>
        ))}
        <View style={styles.flex} />
        <Touchable
          onPress={onClear}
          accessibilityRole="button"
          style={styles.clear}
          testID="codelab.clear"
        >
          <X size={14} color={colors.textSecondary} />
          <Text style={styles.clearText}>Clear</Text>
        </Touchable>
      </View>
      <View style={styles.bbody}>
        {tab === 'input' ? <InputTab {...props} /> : null}
        {tab === 'error' ? <ErrorTab error={props.error} /> : null}
        {tab === 'output' ? <OutputTab {...props} /> : null}
      </View>
    </View>
  );
}

function InputTab({
  customInput,
  onCustomInput,
  useCustom,
  onUseCustom,
}: Props) {
  const styles = useStyles();
  return (
    <View>
      <Lbl>Custom input</Lbl>
      <TextInput
        value={customInput}
        onChangeText={onCustomInput}
        multiline
        numberOfLines={4}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        accessibilityLabel="Custom input"
        style={styles.inp}
        testID="codelab.input"
      />
      <View style={styles.chk}>
        <Checkbox
          checked={useCustom}
          onChange={onUseCustom}
          label="Use this input when I press Run"
          testID="codelab.useInput"
        />
      </View>
      <Text style={[styles.xsMut, styles.mt6]}>
        Custom input is never graded.
      </Text>
    </View>
  );
}

function ErrorTab({ error }: { error: string | null }) {
  const styles = useStyles();
  if (!error) {
    return (
      <Text style={styles.empty}>
        No errors. Compiler and runtime messages show here.
      </Text>
    );
  }
  return (
    <View testID="codelab.error">
      <Sumb tone="no" title="Couldn't run your code" />
      <View style={styles.mt10}>
        <Box value={error} kind="fld" />
      </View>
    </View>
  );
}

function OutputTab(props: Props) {
  const styles = useStyles();
  const { output } = props;
  if (!output) {
    return (
      <Text style={styles.empty}>
        Press <Text style={styles.strong}>Run</Text> to check your code on the
        examples, or <Text style={styles.strong}>Submit</Text> to check it
        against all tests.
      </Text>
    );
  }
  if (output.kind === 'running') {
    return <Sumb tone="wt" title="Running..." testID="codelab.progress" />;
  }
  if (output.kind === 'queued') {
    return (
      <Sumb
        tone="wt"
        title="Queued"
        sub="Usually under 15 seconds"
        testID="codelab.progress"
      />
    );
  }
  if (output.kind === 'checking') {
    return (
      <View testID="codelab.progress">
        <Sumb
          tone="wt"
          title={`Checking test ${output.test} of ${output.total}`}
        />
        <View style={styles.checks}>
          {Array.from({ length: output.total }, (_, i) => (
            <View
              key={i}
              style={[
                styles.check,
                i < output.test - 1 && styles.checkOk,
                i === output.test - 1 && styles.checkRun,
              ]}
            />
          ))}
        </View>
      </View>
    );
  }
  if (output.kind === 'run')
    return (
      <RunView
        result={output.result}
        custom={output.custom}
        input={props.customInput}
      />
    );
  return <SubmitView result={output.result} {...props} />;
}

function RunView({
  result: r,
  custom,
  input,
}: {
  result: RunResult;
  custom: boolean;
  input: string;
}) {
  if (r.kind === 'sql') {
    return (
      <View>
        <Sumb
          tone={r.matches ? 'ok' : 'no'}
          title={
            r.matches
              ? 'Result matches the expected output'
              : "Result doesn't match"
          }
          sub={`${r.rows.length} rows · ${r.ms} ms · Run is never graded`}
          testID="codelab.run.summary"
        />
        <Tc title="Your result">
          <ResultTable
            columns={r.columns}
            rows={r.rows}
            testID="codelab.run.rows"
          />
        </Tc>
      </View>
    );
  }
  if (r.kind === 'custom' || custom) {
    return (
      <View>
        <Sumb
          tone="ok"
          title="Ran with your custom input"
          sub="Run is never graded"
          testID="codelab.run.summary"
        />
        <Tc title="Custom input">
          <Lbl>Input</Lbl>
          <Box value={input} kind="fld" />
          <Lbl>Your output</Lbl>
          <Box value={r.kind === 'custom' ? r.output : ''} kind="fld" />
        </Tc>
      </View>
    );
  }
  return (
    <View>
      <Sumb
        tone={r.passed === r.total ? 'ok' : 'no'}
        title={`${r.passed} / ${r.total} test cases passed (${percent(
          r.passed,
          r.total,
        )}%)`}
        sub="Examples only · nothing is submitted"
        testID="codelab.run.summary"
      />
      {r.cases.map((tc, i) => (
        <CaseCard key={i} n={i + 1} tc={tc} />
      ))}
    </View>
  );
}

function CaseCard({ n, tc }: { n: number; tc: TestCaseResult }) {
  const status = {
    label: tc.passed ? 'Passed' : 'Failed',
    tone: tc.passed ? ('ok' as const) : ('not' as const),
  };
  if (!tc.input)
    return (
      <Tc
        title={`Test case ${n}`}
        status={status}
        testID={`codelab.case.${n}`}
      />
    );
  return (
    <Tc title={`Test case ${n}`} status={status} testID={`codelab.case.${n}`}>
      <Lbl>Input</Lbl>
      <Box value={tc.input} kind="fld" />
      <Lbl>Expected</Lbl>
      <Box value={tc.expected} kind="fld" />
      <Lbl>Your output</Lbl>
      <Box value={tc.output} kind={tc.passed ? 'fld' : 'fldBad'} />
    </Tc>
  );
}

/** Why a hidden test failed, from the verdict. */
function failedText(verdict: string): string {
  switch (verdict) {
    case 'time_limit':
      return 'Your code took longer than the time limit on this test.';
    case 'memory_limit':
      return 'Your code used more memory than the limit on this test.';
    case 'runtime_error':
      return 'Your code stopped with an error on this test.';
    case 'output_limit':
      return 'Your code printed more output than allowed on this test.';
    default:
      return 'Your output was different from the expected answer.';
  }
}

function SubmitView({
  result: r,
  contest,
  onShowHint,
  onAsk,
  onNext,
  onExit,
}: Props & { result: SubmitResult }) {
  const styles = useStyles();
  const firstHidden = r.visible.length + 1;
  return (
    <View>
      <Sumb
        tone={r.accepted ? 'ok' : 'no'}
        title={`${r.passed} / ${r.total} test cases passed (${percent(
          r.passed,
          r.total,
        )}%)`}
        sub={
          r.accepted
            ? `Accepted · ${r.runtime} · ${r.memory}${r.late ? ' · late' : ''}`
            : `${r.verdictLabel} · checking stopped at test ${r.stoppedAt}`
        }
        testID="codelab.submit.summary"
      />
      {r.visible.map((tc, i) => (
        <CaseCard key={i} n={i + 1} tc={tc} />
      ))}
      {r.accepted ? (
        <Tc
          title={`Test cases ${firstHidden} to ${r.total}`}
          hidden
          status={{ label: 'All passed', tone: 'ok' }}
        />
      ) : (
        <>
          {Array.from({ length: r.stoppedAt - firstHidden }, (_, i) => (
            <Tc
              key={i}
              title={`Test case ${firstHidden + i}`}
              hidden
              status={{ label: 'Passed', tone: 'ok' }}
            />
          ))}
          <Tc
            title={`Test case ${r.stoppedAt}`}
            hidden
            status={{ label: 'Failed', tone: 'not' }}
            testID="codelab.submit.failed"
          >
            <Text style={styles.xsMut}>
              {failedText(r.verdict)} Hidden inputs stay private so answers
              can't be hard-coded.
            </Text>
          </Tc>
          {r.stoppedAt < r.total ? (
            <Tc
              title={`Test cases ${r.stoppedAt + 1} to ${r.total}`}
              hidden
              status={{ label: 'Not run', tone: 'mut' }}
            />
          ) : null}
        </>
      )}
      <View style={styles.actions}>
        {r.accepted ? (
          <>
            <Btn
              label="Next problem"
              variant="p"
              size="sm"
              trailingIcon={ArrowRight}
              onPress={onNext}
              testID="codelab.next"
            />
            <Button
              label="Exit"
              variant="outline"
              size="sm"
              onPress={onExit}
              testID="codelab.result.exit"
            />
          </>
        ) : (
          <>
            <Btn
              label="Show a hint"
              size="sm"
              icon={Lightbulb}
              onPress={onShowHint}
              testID="codelab.result.hint"
            />
            {contest ? null : (
              <Btn
                label="Ask Neha"
                size="sm"
                icon={MessageSquare}
                onPress={onAsk}
                testID="codelab.result.ask"
              />
            )}
          </>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  bp: { minHeight: 320, borderTopWidth: 1, borderTopColor: t.colors.border },
  btabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  btab: {
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  btabOn: { borderBottomColor: t.colors.secondary },
  btabText: {
    ...t.typography.tab,
    letterSpacing: 0.52,
    color: t.colors.textSecondary,
  },
  btabTextOn: { color: t.colors.textPrimary },
  clear: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  clearText: {
    ...t.typography.button,
    color: t.colors.textSecondary,
  },
  bbody: { paddingTop: 14, paddingHorizontal: 18, paddingBottom: 60 },
  empty: {
    padding: 24,
    textAlign: 'center',
    ...t.typography.body,
    color: t.colors.textSecondary,
  },
  strong: { ...t.typography.bodyStrong },
  xsMut: { ...t.typography.caption, color: t.colors.textSecondary },
  mt6: { marginTop: 6 },
  mt10: { marginTop: 10 },
  inp: {
    minHeight: 104,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    ...t.typography.bodyLarge,
    color: t.colors.textPrimary,
    backgroundColor: t.colors.surface,
    textAlignVertical: 'top',
  },
  chk: { paddingTop: 8 },
  checks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginVertical: 10,
  },
  check: {
    width: 18,
    height: 18,
    borderRadius: 5,
    backgroundColor: t.colors.surfaceMuted,
  },
  checkOk: { backgroundColor: t.colors.success },
  checkRun: { backgroundColor: t.colors.secondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
}));
