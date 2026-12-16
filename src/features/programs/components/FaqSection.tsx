import React, { useState } from 'react';
import { ChevronRight, MessageSquare } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { typography } from '@theme';
import { Button, Text, Touchable } from '@ui';
import type { Faq } from '../models/programs.types';
import { P, T } from './proto';

/** .pg-faqw: "Frequently asked questions" (first one open) + "Ask your mentor". */
export function FaqSection({
  faqs,
  onAskMentor,
}: {
  faqs: Faq[];
  onAskMentor: () => void;
}) {
  const [open, setOpen] = useState<Record<number, boolean>>({ 0: true });
  return (
    <View style={styles.wrap} testID="programs.faq">
      <Text style={[T.h2, styles.h2]}>Frequently asked questions</Text>
      <View style={styles.list}>
        {faqs.map((f, i) => {
          const expanded = !!open[i];
          return (
            <View key={f.question} style={styles.item}>
              <Touchable
                onPress={() => setOpen(o => ({ ...o, [i]: !expanded }))}
                accessibilityState={{ expanded }}
                style={styles.summary}
                testID={`programs.faq.${i}`}
              >
                <Text style={styles.q}>{f.question}</Text>
                <ChevronRight
                  size={18}
                  color={P.muted}
                  style={{
                    transform: [{ rotate: expanded ? '-90deg' : '90deg' }],
                  }}
                />
              </Touchable>
              {expanded ? (
                <Text
                  style={[T.sm, T.mut, styles.a]}
                  testID={`programs.faq.${i}.answer`}
                >
                  {f.answer}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={styles.ask}>
        <Text style={[T.sm, T.mut]}>Still not sure which one fits you?</Text>
        <Button
          label="Ask your mentor"
          icon={MessageSquare}
          variant="outline"
          size="sm"
          onPress={onAskMentor}
          testID="programs.faq.askMentor"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 48 },
  h2: { marginBottom: 14 },
  list: { borderTopWidth: 1, borderTopColor: P.line },
  item: { borderBottomWidth: 1, borderBottomColor: P.line },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 16,
  },
  q: { flex: 1, ...typography.cardTitle, color: P.ink },
  a: { marginBottom: 14 },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
});
