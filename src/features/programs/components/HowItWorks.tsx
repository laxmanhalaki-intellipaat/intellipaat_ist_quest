import React, { useState } from 'react';
import { ChevronRight, Info } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { typography } from '@theme';
import { Text, Touchable } from '@ui';
import { P, T } from './proto';

const STEPS = [
  ['Pick a program', 'Filter by who you are and the time you have'],
  ['Apply in 2 minutes', 'No test or fee to apply'],
  ['Meet your mentor', 'One mentor guides you all the way'],
  ['Learn week by week', 'Small tasks, written feedback, a verified result'],
] as const;

/** .hiw: "How it works" link that opens a small panel with 4 steps. */
export function HowItWorks() {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.hiw}>
      <Touchable
        onPress={() => setOpen(o => !o)}
        accessibilityState={{ expanded: open }}
        style={styles.link}
        testID="programs.howItWorks"
      >
        <Info size={16} color={P.pu} />
        <Text style={[T.itemTitle, styles.purple]}>How it works</Text>
        <ChevronRight
          size={15}
          color={P.pu}
          style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}
        />
      </Touchable>
      {open ? (
        <View style={styles.panel} testID="programs.howItWorks.panel">
          <Text style={styles.title}>How it works</Text>
          {STEPS.map(([title, text], i) => (
            <View
              key={title}
              style={[styles.step, i > 0 && styles.stepDivider]}
            >
              <View style={styles.num}>
                <Text style={styles.numText}>{i + 1}</Text>
              </View>
              <View style={styles.flex}>
                <Text style={T.itemTitle}>{title}</Text>
                <Text style={[T.xs, T.mut, styles.stepText]}>{text}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hiw: { alignSelf: 'flex-start', marginTop: 12 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  purple: { color: P.pu },
  // prototype .hiw-p: 320 wide dropdown under the link, right-aligned
  panel: {
    position: 'absolute',
    top: 29,
    right: 0,
    width: 320,
    backgroundColor: P.card,
    borderWidth: 1,
    borderColor: P.line,
    borderRadius: 12,
    boxShadow: '0px 20px 50px -12px rgba(17, 24, 39, 0.22)',
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 6,
  },
  title: { ...typography.cardTitle, color: P.ink, marginBottom: 6 },
  step: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  stepDivider: { borderTopWidth: 1, borderTopColor: P.line2 },
  num: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: P.or2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { ...typography.captionStrong, color: P.or },
  flex: { flex: 1 },
  stepText: { marginTop: 3 },
});
