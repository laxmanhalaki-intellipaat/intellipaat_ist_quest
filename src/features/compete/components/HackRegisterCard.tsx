import React, { useState } from 'react';
import { Check, Info } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Checkbox, Chip, Text } from '@ui';
import type { Hackathon } from '../models/compete.types';
import { tagStyle } from './tagStyle';

type Props = {
  hack: Hackathon;
  /** title of the problem statement the student picked (before registering) */
  chosen: string | null;
  /** the registered statement's title */
  registeredStatement: string | null;
  busy: 'register' | 'withdraw' | null;
  errors: { register?: string; withdraw?: string };
  onRegister: () => void;
  onWithdraw: () => void;
};

/**
 * Registration: registered (+ withdraw), the server's blockers (instead of the
 * Register button), or "I accept the rules" + Register.
 */
export function HackRegisterCard({
  hack: h,
  chosen,
  registeredStatement,
  busy,
  errors,
  onRegister,
  onWithdraw,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [accepted, setAccepted] = useState(false);

  if (h.registered) {
    return (
      <Card testID="hack.registration">
        <View style={styles.row}>
          <Text variant="cardTitle" style={styles.flex}>
            Registration
          </Text>
          <Chip
            label={h.team ? `${h.team.name} registered` : 'Registered'}
            icon={Check}
            tone="success"
            style={tagStyle}
            testID="hack.registered"
          />
        </View>
        <Text variant="body" color="textSecondary">
          {registeredStatement
            ? `Your problem: ${registeredStatement}.`
            : "You're in. Watch the rounds below for deadlines."}
        </Text>
        {h.canWithdraw ? (
          <View style={styles.actions}>
            <Button
              label="Withdraw"
              variant="outline"
              size="sm"
              onPress={onWithdraw}
              loading={busy === 'withdraw'}
              testID="hack.withdraw"
            />
          </View>
        ) : null}
        {errors.withdraw ? (
          <Text variant="caption" color="dangerText" style={styles.gapTop}>
            {errors.withdraw}
          </Text>
        ) : null}
      </Card>
    );
  }

  return (
    <Card testID="hack.registration">
      <Text variant="cardTitle" style={styles.title}>
        Registration
      </Text>
      {h.blockers.length > 0 ? (
        <View style={styles.list}>
          {h.blockers.map(b => (
            <View
              key={b.code}
              style={styles.blocker}
              testID={`hack.blocker.${b.code}`}
            >
              <Info size={16} color={colors.warningText} strokeWidth={2} />
              <Text variant="body" style={styles.flex}>
                {b.message}
              </Text>
            </View>
          ))}
        </View>
      ) : h.canRegister ? (
        <View style={styles.list}>
          <Text variant="body" color="textSecondary">
            {chosen
              ? `Your problem: ${chosen}.`
              : 'Pick a problem below, or register now and choose later.'}
          </Text>
          <Checkbox
            checked={accepted}
            onChange={setAccepted}
            label="I accept the rules"
            testID="hack.register.accept"
          />
          <Button
            label={h.team ? 'Register your team' : 'Register'}
            onPress={onRegister}
            disabled={!accepted}
            loading={busy === 'register'}
            testID="hack.register"
          />
        </View>
      ) : (
        <Text
          variant="body"
          color="textSecondary"
          testID="hack.register.closed"
        >
          Registration isn't open right now.
        </Text>
      )}
      {errors.register ? (
        <Text
          variant="caption"
          color="dangerText"
          style={styles.gapTop}
          testID="hack.register.error"
        >
          {errors.register}
        </Text>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  title: { marginBottom: 10 },
  list: { gap: t.space.md },
  blocker: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: t.radii.lg,
    backgroundColor: t.colors.warningSoft,
  },
  actions: { flexDirection: 'row', marginTop: 12 },
  gapTop: { marginTop: 8 },
  flex: { flex: 1 },
}));
