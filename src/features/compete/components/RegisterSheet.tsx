import React, { useState } from 'react';
import { CircleCheck } from 'lucide-react-native';
import { View } from 'react-native';
import { getErrorMessage } from '@services/api';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Checkbox,
  Chip,
  LinkButton,
  SegmentedControl,
  Text,
  TextField,
  toast,
} from '@ui';
import { competeApi } from '../api/compete.api';
import type { Contest } from '../models/compete.types';
import { registered } from '../store/compete.slice';
import { CompeteSheet } from './CompeteSheet';
import { InfoNote } from './InfoNote';

type Props = {
  /** the contest / hackathon being registered for; null = closed */
  contest: Contest | null;
  onClose: () => void;
};

export const REGISTER_RULES = [
  'The clock runs on our server. Refreshing the page never resets your time.',
  'No AI tools or hints during the contest.',
  'If something looks wrong in your result, you can raise an appeal for 7 days.',
];

const LANGUAGES = [
  { key: 'python', label: 'Python' },
  { key: 'cpp', label: 'C++' },
  { key: 'java', label: 'Java' },
] as const;
type Language = (typeof LANGUAGES)[number]['key'];

/** Registration wizard: Eligibility → Your details / Your team → Rules → done. */
export function RegisterSheet({ contest, onClose }: Props) {
  return (
    <CompeteSheet
      open={!!contest}
      onClose={onClose}
      title={contest ? `Register: ${contest.title}` : ''}
      testID="compete.register.sheet"
    >
      {contest ? <RegisterWizard contest={contest} onClose={onClose} /> : null}
    </CompeteSheet>
  );
}

function RegisterWizard({
  contest,
  onClose,
}: {
  contest: Contest;
  onClose: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const isHack = contest.kind === 'hackathon';
  const steps = isHack
    ? ['Eligibility', 'Your team', 'Rules']
    : ['Eligibility', 'Your details', 'Rules'];

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const userName = useAppSelector(s => s.auth.user?.name ?? '');
  const [name, setName] = useState(userName);
  const [alias, setAlias] = useState(false);
  const [language, setLanguage] = useState<Language>('python');
  const [team, setTeam] = useState('');
  const [invite, setInvite] = useState('');
  const [agree, setAgree] = useState(false);

  const submit = async () => {
    if (!agree) {
      toast.error('Please tick "I agree" to continue', { placement: 'bottom' });
      return;
    }
    setSending(true);
    try {
      await competeApi.register(contest, { name: team, invite });
      dispatch(registered(contest.id));
      setDone(true);
    } catch (e) {
      toast.error(getErrorMessage(e), { placement: 'bottom' });
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <View style={styles.done} testID="compete.register.done">
        <CircleCheck size={40} color={colors.success} />
        <Text variant="headline">Registered</Text>
        <Text variant="bodyLarge" color="textSecondary" style={styles.center}>
          {isHack
            ? 'We sent invites to your teammates. Your team is confirmed when they accept.'
            : 'We will remind you 1 hour before it starts.'}
        </Text>
        <Button
          label="Done"
          onPress={onClose}
          style={styles.full}
          testID="compete.register.close"
        />
      </View>
    );
  }

  return (
    <View style={styles.body}>
      <View style={styles.progress} testID="compete.register.step">
        <Text variant="captionStrong" color="textSecondary">
          {`Step ${step + 1} of ${steps.length} · ${steps[step]}`}
        </Text>
        <View style={styles.bars}>
          {steps.map((s, i) => (
            <View key={s} style={[styles.bar, i <= step && styles.barOn]} />
          ))}
        </View>
      </View>

      {step === 0 ? (
        <View style={styles.body}>
          <InfoNote
            tone="success"
            icon={CircleCheck}
            text="You're eligible. Open to B.Tech CSE and AI students, Semesters 1 to 6, at all IST campuses."
            testID="compete.register.eligible"
          />
          <Fact label="When" value={contest.when} />
          <Fact label="Format" value={contest.format} />
        </View>
      ) : null}

      {step === 1 && !isHack ? (
        <View style={styles.body}>
          <TextField
            label="Name on the scoreboard"
            value={alias ? 'Coder #4521' : name}
            editable={!alias}
            onChangeText={setName}
            placeholder="Your name"
            testID="compete.register.name"
          />
          <Checkbox
            checked={alias}
            onChange={setAlias}
            label="Use an alias instead of my name"
            testID="compete.register.alias"
          />
          <Text variant="bodyStrong">Preferred language</Text>
          <SegmentedControl
            segments={[...LANGUAGES]}
            active={language}
            onChange={setLanguage}
            fullWidth
            testID="compete.register.language"
          />
        </View>
      ) : null}

      {step === 1 && isHack ? (
        <View style={styles.body}>
          <TextField
            label="Team name"
            value={team}
            onChangeText={setTeam}
            placeholder="e.g. Stack Smashers"
            testID="compete.register.team"
          />
          <TextField
            label="Invite teammates"
            placeholder="Type a name or IST email"
            value={invite}
            onChangeText={setInvite}
            testID="compete.register.invite"
          />
          <View style={styles.chips}>
            <Chip label="Meera Pillai" tone="secondary" />
            <Chip label="Rohan Das" tone="secondary" />
          </View>
          <Text variant="body" color="textSecondary">
            Teams of 2 to 4. No team yet?
          </Text>
          <LinkButton
            label="List me as looking for a team"
            onPress={() =>
              toast.success('Listed as looking for a team', {
                placement: 'bottom',
              })
            }
            testID="compete.register.lookingForTeam"
          />
        </View>
      ) : null}

      {step === 2 ? (
        <View style={styles.body}>
          {REGISTER_RULES.map((r, i) => (
            <View key={r} style={styles.rule}>
              <Text variant="bodyStrong" color="primary">{`${i + 1}.`}</Text>
              <Text variant="bodyLarge" style={styles.flex}>
                {r}
              </Text>
            </View>
          ))}
          <Checkbox
            checked={agree}
            onChange={setAgree}
            label="I agree to the contest rules"
            testID="compete.register.agree"
          />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          label={step === 0 ? 'Cancel' : 'Back'}
          variant="outline"
          onPress={step === 0 ? onClose : () => setStep(s => s - 1)}
          style={styles.flex}
          testID="compete.register.back"
        />
        {step < steps.length - 1 ? (
          <Button
            label="Continue"
            onPress={() => setStep(s => s + 1)}
            style={styles.flex}
            testID="compete.register.next"
          />
        ) : (
          <Button
            label="Register"
            onPress={submit}
            loading={sending}
            style={styles.flex}
            testID="compete.register.submit"
          />
        )}
      </View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.fact}>
      <Text variant="body" color="textSecondary" style={styles.factLabel}>
        {label}
      </Text>
      <Text variant="bodyStrong" style={styles.flex}>
        {value}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  body: { gap: t.space.md },
  progress: { gap: t.space.sm },
  bars: { flexDirection: 'row', gap: t.space.xs },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: t.colors.progressTrack,
  },
  barOn: { backgroundColor: t.colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  rule: { flexDirection: 'row', gap: t.space.sm },
  fact: { flexDirection: 'row', gap: t.space.md },
  factLabel: { width: 64 },
  actions: { flexDirection: 'row', gap: t.space.md, marginTop: t.space.sm },
  flex: { flex: 1 },
  done: { alignItems: 'center', gap: t.space.md, paddingVertical: t.space.lg },
  center: { textAlign: 'center' },
  full: { alignSelf: 'stretch' },
}));
