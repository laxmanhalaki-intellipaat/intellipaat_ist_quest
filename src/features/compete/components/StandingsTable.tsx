import React from 'react';
import { ScrollView, View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';
import type { StandingCell, StandingRow } from '../models/compete.types';

type Props = {
  rows: StandingRow[];
  /** problem letters (A–E) for the per-problem columns; omit for the short board */
  letters?: string[];
  testID?: string;
};

/** prototype .stand column widths (min-width 620) */
const W = { rank: 32, team: 161, solved: 61, time: 52, cell: 68 };

function cellMain(c: StandingCell): string {
  switch (c.kind) {
    case 'solved':
      return String(c.minute);
    case 'failed':
      return `(+${c.tries})`;
    case 'pending':
      return '?';
    default:
      return '';
  }
}

function cellSmall(c: StandingCell): string | null {
  if (c.kind === 'solved') return c.wrongTries ? `+${c.wrongTries}` : null;
  if (c.kind === 'pending') return `${c.count} pending`;
  return null;
}

function cellLabel(letter: string, c: StandingCell): string {
  switch (c.kind) {
    case 'solved':
      return `${letter}: solved at minute ${c.minute}, ${c.wrongTries} wrong tries`;
    case 'failed':
      return `${letter}: tried ${c.tries} times, not solved`;
    case 'pending':
      return `${letter}: ${c.count} pending after the freeze`;
    default:
      return `${letter}: not tried`;
  }
}

const rowLabel = (r: StandingRow, letters?: string[]) =>
  `Rank ${r.rank}, ${r.team}${r.isYou ? ', your team' : ''}, ${
    r.solved
  } solved, ${r.time} minutes${
    letters
      ? '. ' + r.cells.map((c, i) => cellLabel(letters[i] ?? '', c)).join('. ')
      : ''
  }`;

/**
 * Short board (prototype `.sb` rows, no letters) or the full standings table
 * (prototype `table.stand`, scrolls sideways).
 */
export function StandingsTable({ rows, letters, testID }: Props) {
  const styles = useStyles();

  if (!letters) {
    return (
      <View testID={testID}>
        <View style={[styles.sb, styles.sbHead]}>
          <Text style={[styles.sbHeadText, styles.sbRank]}>#</Text>
          <Text style={[styles.sbHeadText, styles.flex]}>Team</Text>
          <Text style={[styles.sbHeadText, styles.sbSolved]}>Solved</Text>
          <Text style={[styles.sbHeadText, styles.sbTime]}>Time</Text>
        </View>
        {rows.map(r => (
          <View
            key={r.rank}
            style={[styles.sb, r.isYou && styles.sbYou]}
            testID={testID ? `${testID}.row.${r.rank}` : undefined}
            accessible
            accessibilityLabel={rowLabel(r)}
          >
            <Text style={[styles.sbText, styles.semibold, styles.sbRank]}>
              {r.rank}
            </Text>
            <Text style={[styles.sbText, styles.flex]} numberOfLines={1}>
              {r.isYou ? `${r.team} (you)` : r.team}
            </Text>
            <Text style={[styles.sbText, styles.sbSolved]}>{r.solved}</Text>
            <Text style={[styles.sbText, styles.sbTime]}>{r.time}</Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
    >
      <View>
        <View style={styles.tr}>
          <Text style={[styles.th, { width: W.rank }]}>#</Text>
          <Text style={[styles.th, { width: W.team }]}>Team</Text>
          <Text style={[styles.th, { width: W.solved }]}>Solved</Text>
          <Text style={[styles.th, { width: W.time }]}>Time</Text>
          {letters.map(l => (
            <Text key={l} style={[styles.th, styles.center, { width: W.cell }]}>
              {l}
            </Text>
          ))}
        </View>
        {rows.map(r => (
          <View
            key={r.rank}
            style={[styles.tr, r.isYou && styles.trYou]}
            testID={testID ? `${testID}.row.${r.rank}` : undefined}
            accessible
            accessibilityLabel={rowLabel(r, letters)}
          >
            <View style={[styles.td, { width: W.rank }]}>
              <Text variant="bodyStrong">{r.rank}</Text>
            </View>
            <View style={[styles.td, { width: W.team }]}>
              <Text style={styles.teamName}>
                {r.isYou ? `${r.team} (you)` : r.team}
              </Text>
            </View>
            <View style={[styles.td, { width: W.solved }]}>
              <Text variant="bodyStrong" style={styles.right}>
                {r.solved}
              </Text>
            </View>
            <View style={[styles.td, { width: W.time }]}>
              <Text variant="body" style={styles.right}>
                {r.time}
              </Text>
            </View>
            {r.cells.map((c, i) => {
              const small = cellSmall(c);
              const tone =
                c.kind === 'solved'
                  ? styles.cSolved
                  : c.kind === 'failed'
                  ? styles.cFailed
                  : c.kind === 'pending'
                  ? styles.cPending
                  : null;
              const fg =
                c.kind === 'solved'
                  ? styles.fSolved
                  : c.kind === 'failed'
                  ? styles.fFailed
                  : styles.fPending;
              return (
                <View key={i} style={[styles.td, styles.sc, tone]}>
                  {c.kind !== 'none' ? (
                    <Text style={[styles.scMain, fg]}>{cellMain(c)}</Text>
                  ) : null}
                  {small ? (
                    <Text style={[styles.scSmall, fg]}>{small}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  semibold: { ...t.typography.bodyStrong },
  // short board: grid 36 / 1fr / 64 / 72, gap 10, padding 11×14, 15px
  sb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  sbHead: { paddingVertical: 10 },
  sbHeadText: {
    ...t.typography.caption,
    color: t.colors.textSecondary,
  },
  sbText: {
    ...t.typography.body,
    color: t.colors.textPrimary,
  },
  sbRank: { width: 36 },
  sbSolved: { width: 64, textAlign: 'right' },
  sbTime: { width: 72, textAlign: 'right' },
  sbYou: {
    backgroundColor: t.colors.primarySoft,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.primary,
    paddingLeft: 11,
  },
  // full table
  tr: { flexDirection: 'row', alignItems: 'stretch' },
  trYou: { backgroundColor: t.colors.primarySoft },
  th: {
    ...t.typography.captionStrong,
    color: t.colors.textSecondary,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  td: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  teamName: {
    ...t.typography.body,
  },
  right: { textAlign: 'right' },
  center: { textAlign: 'center' },
  sc: { width: W.cell, alignItems: 'center' },
  scMain: { ...t.typography.captionStrong },
  scSmall: {
    ...t.typography.chip,
    opacity: 0.8,
  },
  cSolved: { backgroundColor: t.colors.successSoft },
  cFailed: { backgroundColor: t.colors.dangerSoft },
  cPending: { backgroundColor: t.colors.warningSoft },
  fSolved: { color: t.colors.successText },
  fFailed: { color: t.colors.dangerText },
  fPending: { color: t.colors.warningText },
}));
