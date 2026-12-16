import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Program } from '../models/programs.types';
import { PROGRAM_ICONS } from './programIcons';
import { P } from './proto';

const TONE = {
  gr: { bg: P.gr2, fg: P.gr },
  or: { bg: P.or2, fg: P.or },
  pu: { bg: P.pu2, fg: P.pu },
  am: { bg: P.am2, fg: P.am },
  rd: { bg: P.rd2, fg: P.rd },
};

/** .pg-ic: 40 square radius 10 (sm: 26 radius 7), tinted. */
export function ProgramIconTile({
  program,
  small,
}: {
  program: Program;
  small?: boolean;
}) {
  const Icon = PROGRAM_ICONS[program.icon];
  const c = TONE[program.tone];
  return (
    <View style={[small ? styles.sm : styles.md, { backgroundColor: c.bg }]}>
      <Icon size={small ? 15 : 20} color={c.fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  md: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sm: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
