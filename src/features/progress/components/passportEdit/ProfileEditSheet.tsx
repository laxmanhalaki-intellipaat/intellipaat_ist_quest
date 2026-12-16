import React, { useState } from 'react';
import { View } from 'react-native';
import { errorCode, getErrorMessage } from '@services/api';
import { makeStyles } from '@theme';
import { Button, Text, TextField, toast } from '@ui';
import { progressApi } from '../../api/progress.api';
import type {
  PassportEditState,
  PassportProfileForm,
} from '../../models/progress.types';
import { PassportSheet } from './PassportSheet';

type Props = {
  open: boolean;
  edit: PassportEditState;
  onClose: () => void;
  /** saved: reload the Passport */
  onSaved: () => void;
};

const HTTPS = /^https:\/\/\S+$/;
const LINKS = [
  { key: 'github', label: 'GitHub', placeholder: 'https://github.com/your-name' },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'https://www.linkedin.com/in/your-name',
  },
  { key: 'website', label: 'Website', placeholder: 'https://your-site.dev' },
] as const;

/** Passport → Edit profile: headline, bio, links, interests, own skills (web: Passport → Profile). */
export function ProfileEditSheet({ open, edit, onClose, onSaved }: Props) {
  return (
    <PassportSheet
      open={open}
      onClose={onClose}
      title="Edit your Passport profile"
      intro="Your name, roll number and program come from IST and can't be changed here."
      testID="passport.editProfile"
    >
      {edit.profile ? (
        <ProfileForm edit={edit} onClose={onClose} onSaved={onSaved} />
      ) : (
        <Text color="textSecondary">
          Your profile couldn't load. Pull down on the Passport to refresh.
        </Text>
      )}
    </PassportSheet>
  );
}

function ProfileForm({
  edit,
  onClose,
  onSaved,
}: Omit<Props, 'open'>) {
  const styles = useStyles();
  const start = edit.profile!;
  const [f, setF] = useState<PassportProfileForm>({
    headline: start.headline,
    bio: start.bio,
    github: start.github,
    linkedin: start.linkedin,
    website: start.website,
    interests: start.interests,
    skills: start.skills,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof PassportProfileForm, string>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k: keyof PassportProfileForm) => (v: string) =>
    setF(x => ({ ...x, [k]: v }));

  const save = async () => {
    const next: typeof errors = {};
    LINKS.forEach(l => {
      const v = f[l.key].trim();
      if (v && !HTTPS.test(v)) next[l.key] = 'Use a full link starting with https://';
    });
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await progressApi.saveProfile(f, edit);
      toast.success('Passport profile saved', { placement: 'bottom' });
      onSaved();
      onClose();
    } catch (e) {
      if (errorCode(e) === 'istc_invalid_url')
        setErrors({ github: getErrorMessage(e) });
      else setFormError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.body}>
      <TextField
        label="Headline"
        optional
        value={f.headline}
        onChangeText={set('headline')}
        placeholder="e.g. First-year CSE student who loves web apps"
        maxLength={140}
        testID="passport.editProfile.headline"
      />
      <TextField
        label="About you"
        optional
        value={f.bio}
        onChangeText={set('bio')}
        placeholder="What you are learning and building"
        multiline
        maxLength={1000}
        showCount
        style={styles.multi}
        testID="passport.editProfile.bio"
      />
      {LINKS.map(l => (
        <TextField
          key={l.key}
          label={l.label}
          optional
          value={f[l.key]}
          onChangeText={set(l.key)}
          placeholder={l.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          error={errors[l.key]}
          testID={`passport.editProfile.${l.key}`}
        />
      ))}
      <TextField
        label="Interests"
        optional
        value={f.interests}
        onChangeText={set('interests')}
        placeholder="e.g. Web development, Open source"
        testID="passport.editProfile.interests"
      />
      <TextField
        label="Skills you have (self-reported)"
        optional
        value={f.skills}
        onChangeText={set('skills')}
        placeholder="e.g. Python, Git & GitHub"
        testID="passport.editProfile.skills"
      />
      <Text variant="caption" color="textSecondary">
        Separate interests and skills with commas. IST checks only the skills
        you prove in level tests.
      </Text>
      {formError ? (
        <Text color="danger" testID="passport.editProfile.error">
          {formError}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button
          label="Cancel"
          variant="outline"
          onPress={onClose}
          style={styles.flex}
          testID="passport.editProfile.cancel"
        />
        <Button
          label="Save"
          onPress={save}
          loading={saving}
          disabled={saving}
          style={styles.flex}
          testID="passport.editProfile.save"
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  body: { gap: t.space.lg },
  multi: { minHeight: 96, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
}));
