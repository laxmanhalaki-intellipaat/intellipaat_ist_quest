import React from 'react';
import { Clock, Lock, MessageSquare } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Text, Touchable } from '@ui';
import type { HintRow, LabMode, LabProblem } from '../../models/codeLab.types';
import { Box, Lbl, QCard, ResultTable, Tag } from '../Proto';

type Props = {
  problem: LabProblem;
  mode: LabMode;
  /** contests, or hints turned off for this assignment / quest */
  hintsOff: boolean;
  hints: HintRow[];
  onShowHint: (step: number) => void;
  onAsk: () => void;
  /** reports the hints card's y (inside this pane) so "Show hints" can scroll to it */
  onHintsLayout?: (y: number) => void;
};

/** `.lp` — question side of Code Lab: title, tags, question cards, hints, ask. */
export function ProblemPane({
  problem: p,
  mode,
  hintsOff,
  hints,
  onShowHint,
  onAsk,
  onHintsLayout,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const contest = mode === 'contest';
  const sql = p.kind === 'sql';

  return (
    <View style={styles.lp} testID="codelab.problem">
      <Text variant="display" accessibilityRole="header">
        {p.title}
      </Text>
      <View style={styles.tags}>
        <Tag label={p.difficulty} />
        {sql ? <Tag label="SQL" /> : null}
        {p.tags.slice(0, 2).map(t => (
          <Tag key={t} label={t} />
        ))}
        <Tag label={`${p.timeLimit} · ${p.memoryLimit}`} icon={Clock} />
      </View>

      <QCard title="Question">
        <Text style={styles.p}>
          {p.statement.split(/\*\*(.+?)\*\*/).map((part, i) =>
            i % 2 ? (
              <Text key={i} style={styles.b}>
                {part}
              </Text>
            ) : (
              part
            ),
          )}
        </Text>
      </QCard>

      {p.examples.map((e, i) => (
        <QCard
          key={i}
          title={i === 0 ? 'Example' : `Example ${i + 1}`}
          testID={`codelab.example.${i + 1}`}
        >
          <Lbl>Input</Lbl>
          <Box value={e.input} kind="dkb" />
          <Lbl style={styles.mt14}>Expected output</Lbl>
          <Box value={e.expected} kind="grb" />
          {e.note ? (
            <Text style={[styles.pMut, styles.mt10]}>{e.note}</Text>
          ) : null}
        </QCard>
      ))}

      {p.limits ? (
        <QCard title="Input and limits">
          {p.limits.format ? (
            <Text style={[styles.p, styles.mb6]}>{p.limits.format}</Text>
          ) : null}
          {p.limits.output ? (
            <Text style={[styles.p, styles.mb6]}>{p.limits.output}</Text>
          ) : null}
          {p.limits.bounds ? (
            <Text style={styles.pMut}>{p.limits.bounds}</Text>
          ) : null}
        </QCard>
      ) : null}

      {p.tables?.length ? (
        <QCard title="Tables">
          {p.tables.map((t, i) => (
            <View key={t.name}>
              <Lbl style={i > 0 ? styles.mt12 : undefined}>{t.name}</Lbl>
              <Box value={t.columns} kind="dkb" />
            </View>
          ))}
        </QCard>
      ) : null}

      {p.expectedRows && p.resultColumns ? (
        <QCard title="Expected output">
          <ResultTable columns={p.resultColumns} rows={p.expectedRows} />
          {p.footnote ? (
            <Text style={[styles.pMut, styles.mt8]}>{p.footnote}</Text>
          ) : null}
        </QCard>
      ) : null}

      <View onLayout={e => onHintsLayout?.(e.nativeEvent.layout.y)}>
        <QCard title="Hints" testID="codelab.hints">
          {hintsOff ? (
            <Text style={styles.pMut}>
              {contest
                ? 'Hints are off during contests.'
                : 'Hints are off for this problem.'}
            </Text>
          ) : !hints.length ? (
            <Text style={styles.pMut}>No hints for this problem.</Text>
          ) : (
            <>
              {hints.map((r, i) => (
                <View
                  key={r.key}
                  style={[styles.hrow, i < hints.length - 1 && styles.hrowLine]}
                >
                  <View style={styles.flex}>
                    <Text variant="cardTitle">{r.title}</Text>
                    <Text
                      variant="caption"
                      color={r.shown ? 'textPrimary' : 'textSecondary'}
                      testID={`codelab.hint.${r.key}.text`}
                    >
                      {r.shown ? r.text : r.rule}
                    </Text>
                  </View>
                  {r.open && !r.shown ? (
                    <Button
                      label="Show"
                      variant="outline"
                      size="sm"
                      onPress={() => onShowHint(i + 1)}
                      testID={`codelab.hint.${r.key}.show`}
                    />
                  ) : !r.open ? (
                    <Lock
                      size={15}
                      color={colors.textSecondary}
                      accessibilityLabel="Locked"
                    />
                  ) : null}
                </View>
              ))}
              <Text style={[styles.pMut, styles.mt8]}>
                Using a hint is noted but never stops you from completing the
                problem.
              </Text>
            </>
          )}
        </QCard>
      </View>

      {contest ? null : (
        <Touchable
          onPress={onAsk}
          accessibilityRole="link"
          style={styles.ask}
          testID="codelab.ask"
        >
          <MessageSquare size={15} color={colors.secondary} />
          <Text variant="bodyStrong" color="secondary">
            Stuck? Ask Neha
          </Text>
        </Touchable>
      )}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  lp: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  flex: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  // question text = description role
  p: { ...t.typography.body, color: t.colors.textPrimary },
  b: { ...t.typography.bodyStrong },
  pMut: { ...t.typography.body, color: t.colors.textSecondary },
  mb6: { marginBottom: 5 },
  mt8: { marginTop: 7 },
  mt10: { marginTop: 9 },
  mt12: { marginTop: 12 },
  mt14: { marginTop: 14 },
  hrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  hrowLine: { borderBottomWidth: 1, borderBottomColor: t.colors.border },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 18,
    alignSelf: 'flex-start',
  },
}));
