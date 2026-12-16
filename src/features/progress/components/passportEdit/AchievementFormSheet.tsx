import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { errorCode, getErrorMessage } from '@services/api';
import { makeStyles, useTheme } from '@theme';
import { Button, ErrorState, Text, TextField, toast } from '@ui';
import { EMPTY_ACHIEVEMENT, OUTCOME } from '../../api/passport.mappers';
import { progressApi } from '../../api/progress.api';
import type { AchievementForm } from '../../models/progress.types';
import { PassportSheet } from './PassportSheet';
import { PickChips } from './PickChips';

type Props = {
  open: boolean;
  onClose: () => void;
  /** editing a draft: its id, version and current values; else a new one */
  editing?: { id: string; version: number; form: AchievementForm };
  /** saved: the achievement's id (new or edited) */
  onSaved: (id: string) => void;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HTTPS = /^https:\/\/\S+$/;
const OUTCOMES = Object.entries(OUTCOME).map(([key, label]) => ({ key, label }));

type Errors = Partial<Record<keyof AchievementForm, string>>;

/** Add an achievement (web: Passport → Add achievement), or edit a draft. */
export function AchievementFormSheet({ open, onClose, editing, onSaved }: Props) {
  return (
    <PassportSheet
      open={open}
      onClose={onClose}
      title={editing ? 'Edit details' : 'Add an achievement'}
      intro={
        editing
          ? undefined
          : 'It is saved as a draft. Add proof, then send it to IST to check.'
      }
      testID="achievementForm"
    >
      <Form editing={editing} onClose={onClose} onSaved={onSaved} />
    </PassportSheet>
  );
}

function Form({ editing, onClose, onSaved }: Omit<Props, 'open'>) {
  const styles = useStyles();
  const { colors } = useTheme();
  const cats = useAsyncData(
    () => (editing ? Promise.resolve([]) : progressApi.achievementCategories()),
    [],
  );
  const [f, setF] = useState<AchievementForm>(editing?.form ?? EMPTY_ACHIEVEMENT);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k: keyof AchievementForm) => (v: string) =>
    setF(x => ({ ...x, [k]: v }));

  const check = (): Errors => {
    const e: Errors = {};
    if (!editing && !f.category) e.category = 'Choose a category';
    if (!f.title.trim()) e.title = 'Add a title';
    if (f.startDate.trim() && !DATE.test(f.startDate.trim()))
      e.startDate = 'Use the form 2026-12-16';
    if (f.endDate.trim() && !DATE.test(f.endDate.trim()))
      e.endDate = 'Use the form 2026-12-16';
    if (
      !e.startDate &&
      !e.endDate &&
      f.startDate.trim() &&
      f.endDate.trim() &&
      f.endDate.trim() < f.startDate.trim()
    )
      e.endDate = 'The end date is before the start date';
    if (f.link.trim() && !HTTPS.test(f.link.trim()))
      e.link = 'Use a full link starting with https://';
    return e;
  };

  const save = async () => {
    const e = check();
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      if (editing) {
        await progressApi.updateAchievement(editing.id, f, editing.version);
        toast.success('Details saved', { placement: 'bottom' });
        onSaved(editing.id);
      } else {
        const id = await progressApi.createAchievement(f);
        toast.success('Saved as a draft', { placement: 'bottom' });
        onSaved(id);
      }
      onClose();
    } catch (err) {
      const code = errorCode(err);
      const msg = getErrorMessage(err);
      if (code === 'istc_title_required') setErrors({ title: msg });
      else if (code === 'istc_invalid_date') setErrors({ endDate: msg });
      else if (code === 'istc_invalid_url') setErrors({ link: msg });
      else if (code === 'istc_invalid_category') setErrors({ category: msg });
      else setFormError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.body}>
      {editing ? null : cats.loading ? (
        <ActivityIndicator color={colors.primary} testID="achievementForm.loading" />
      ) : cats.failed ? (
        <ErrorState
          title="Couldn't load the categories"
          message={cats.error}
          onRetry={cats.retry}
        />
      ) : (
        <View style={styles.gap6}>
          <PickChips
            label="Category"
            options={(cats.data ?? []).map(c => ({ key: c.code, label: c.name }))}
            value={f.category}
            onChange={set('category')}
            testID="achievementForm.category"
          />
          {errors.category ? (
            <Text variant="caption" color="danger">
              {errors.category}
            </Text>
          ) : null}
          <Text variant="caption" color="textSecondary">
            Startups, open source and awards have longer forms. Add those on
            the IST website.
          </Text>
        </View>
      )}
      <TextField
        label="Title"
        required
        value={f.title}
        onChangeText={set('title')}
        placeholder="e.g. Smart India Hackathon 2026: finalist"
        maxLength={255}
        error={errors.title}
        testID="achievementForm.title"
      />
      <TextField
        label="Issuer or organiser"
        optional
        value={f.issuer}
        onChangeText={set('issuer')}
        placeholder="e.g. Ministry of Education"
        maxLength={255}
        testID="achievementForm.issuer"
      />
      <PickChips
        label="Outcome"
        options={OUTCOMES}
        value={f.outcome}
        onChange={set('outcome')}
        clearable
        testID="achievementForm.outcome"
      />
      <View style={styles.row}>
        <View style={styles.flex}>
        <TextField
          label="Start date"
          optional
          value={f.startDate}
          onChangeText={set('startDate')}
          placeholder="2026-12-01"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          error={errors.startDate}
          testID="achievementForm.start"
        />
        </View>
        <View style={styles.flex}>
        <TextField
          label="End date"
          optional
          value={f.endDate}
          onChangeText={set('endDate')}
          placeholder="2026-12-02"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          error={errors.endDate}
          testID="achievementForm.end"
        />
        </View>
      </View>
      <TextField
        label="Your role"
        optional
        value={f.role}
        onChangeText={set('role')}
        placeholder="e.g. Team lead"
        maxLength={60}
        testID="achievementForm.role"
      />
      <TextField
        label="Description"
        optional
        value={f.description}
        onChangeText={set('description')}
        placeholder="What it was and what you did"
        multiline
        maxLength={5000}
        style={styles.multi}
        testID="achievementForm.description"
      />
      <TextField
        label="Your own contribution"
        optional
        value={f.contribution}
        onChangeText={set('contribution')}
        placeholder="The part you did yourself"
        multiline
        maxLength={3000}
        style={styles.multi}
        testID="achievementForm.contribution"
      />
      {editing ? null : (
        <TextField
          label="Proof link"
          optional
          value={f.link}
          onChangeText={set('link')}
          placeholder="https://… certificate or result page"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          error={errors.link}
          testID="achievementForm.link"
        />
      )}
      {formError ? (
        <Text color="danger" testID="achievementForm.error">
          {formError}
        </Text>
      ) : null}
      <View style={styles.row}>
        <Button
          label="Cancel"
          variant="outline"
          onPress={onClose}
          style={styles.flex}
          testID="achievementForm.cancel"
        />
        <Button
          label={editing ? 'Save' : 'Save draft'}
          onPress={save}
          loading={saving}
          disabled={saving}
          style={styles.flex}
          testID="achievementForm.save"
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  body: { gap: t.space.lg },
  gap6: { gap: 6 },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  multi: { minHeight: 88, textAlignVertical: 'top' },
}));
