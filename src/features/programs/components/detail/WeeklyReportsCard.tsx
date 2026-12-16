import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { typography } from '@theme';
import { Button, Text, Touchable } from '@ui';
import type { WeeklyReportInput } from '../../api/programs.api';
import type { ReportWeek, WeeklyReport } from '../../models/programs.types';
import { P, PField, S, T, Tag } from '../proto';
import { ErrorLine, SectionCard, errorText } from './common';

const REPORT_ERRORS = {
  qst_report_locked:
    "Your mentor has reviewed this report, so it can't be changed.",
  qst_empty_text: 'Say what you did and what is next.',
  qst_bad_week: 'Pick one of the listed weeks.',
};

type Form = { done: string; next: string; blockers: string; hours: string };
const EMPTY: Form = { done: '', next: '', blockers: '', hours: '' };

/** Weekly reports: pick a week, write (or edit) its report. */
export function WeeklyReportsCard({
  weeks,
  reports,
  canReport,
  onSubmit,
}: {
  weeks: ReportWeek[];
  reports: WeeklyReport[];
  canReport: boolean;
  onSubmit: (input: WeeklyReportInput) => Promise<void>;
}) {
  const [week, setWeek] = useState(weeks[0]?.week ?? '');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const selected = weeks.find(w => w.week === week) ?? weeks[0];
  const report = reports.find(r => r.week === selected?.week) ?? null;
  const showForm = canReport && !!selected && (!report || editing);

  const pick = (w: string) => {
    setWeek(w);
    setEditing(false);
    setForm(EMPTY);
    setError(null);
  };
  const edit = (r: WeeklyReport) => {
    setForm({
      done: r.done,
      next: r.next,
      blockers: r.blockers,
      hours: r.hours != null ? String(r.hours) : '',
    });
    setError(null);
    setEditing(true);
  };
  const set = (key: keyof Form) => (text: string) =>
    setForm(f => ({ ...f, [key]: text }));

  const send = async () => {
    if (!selected) return;
    if (!form.done.trim() || !form.next.trim()) {
      setError(REPORT_ERRORS.qst_empty_text);
      return;
    }
    const hours = form.hours.trim()
      ? Number(form.hours.replace(',', '.'))
      : undefined;
    if (hours !== undefined && (!Number.isFinite(hours) || hours < 0)) {
      setError('Hours must be a number, like 6 or 7.5.');
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onSubmit({
        week: selected.week,
        done: form.done.trim(),
        next: form.next.trim(),
        ...(form.blockers.trim() ? { blockers: form.blockers.trim() } : {}),
        ...(hours !== undefined ? { hours } : {}),
      });
      setEditing(false);
      setForm(EMPTY);
    } catch (e) {
      setError(errorText(e, REPORT_ERRORS));
    } finally {
      setSending(false);
    }
  };

  return (
    <SectionCard title="Weekly reports" testID="program.reports">
      {weeks.length === 0 ? (
        <Text style={[T.sm, T.mut]}>
          Reports open in the first week of the program.
        </Text>
      ) : (
        <View style={styles.chips}>
          {weeks.map(w => {
            const on = w.week === selected?.week;
            return (
              <Touchable
                key={w.week}
                onPress={() => pick(w.week)}
                accessibilityState={{ selected: on }}
                style={[styles.chip, on && styles.chipOn]}
                testID={`program.reports.week.${w.week}`}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>
                  {w.label}
                </Text>
              </Touchable>
            );
          })}
        </View>
      )}

      {selected ? (
        <View style={[S.row, styles.weekHead]}>
          <Text style={[T.xs, T.mut, S.flex]}>
            Week of {selected.label} · {selected.due}
          </Text>
          {report ? (
            <Tag
              label={report.statusLabel}
              tone={report.tone}
              testID="program.report.status"
            />
          ) : (
            <Tag label="Not sent" />
          )}
        </View>
      ) : null}

      {report && !editing ? (
        <View testID={`program.report.${report.id}`}>
          <ReportField label="What did you finish?" text={report.done} />
          <ReportField label="What's next?" text={report.next} />
          {report.blockers ? (
            <ReportField label="Blockers" text={report.blockers} />
          ) : null}
          <Text style={[T.xs, T.mut, styles.meta]}>
            {[report.sent, report.hours != null ? `${report.hours} hours` : '']
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {report.canEdit ? (
            <Button
              label="Edit report"
              variant="outline"
              size="sm"
              onPress={() => edit(report)}
              style={styles.start}
              testID="program.report.edit"
            />
          ) : null}
        </View>
      ) : null}

      {showForm ? (
        <View testID="program.report.form">
          <PField
            label="What did you finish?"
            rows={3}
            value={form.done}
            onChangeText={set('done')}
            placeholder="e.g. Fixed issue #42 and wrote its tests"
            testID="program.report.done"
          />
          <PField
            label="What's next?"
            rows={2}
            value={form.next}
            onChangeText={set('next')}
            placeholder="e.g. Start the second beginner issue"
            testID="program.report.next"
          />
          <PField
            label="Anything blocking you?"
            optional
            rows={2}
            value={form.blockers}
            onChangeText={set('blockers')}
            placeholder="e.g. Waiting for a review on my PR"
            testID="program.report.blockers"
          />
          <PField
            label="Hours this week"
            optional
            keyboardType="decimal-pad"
            value={form.hours}
            onChangeText={set('hours')}
            placeholder="e.g. 6"
            testID="program.report.hours"
          />
          <ErrorLine text={error} testID="program.report.error" />
          <View style={[S.row, styles.actions]}>
            <Button
              label={editing ? 'Save changes' : 'Submit report'}
              variant="primaryOutline"
              onPress={send}
              loading={sending}
              testID="program.report.submit"
            />
            {editing ? (
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => {
                  setEditing(false);
                  setError(null);
                }}
                testID="program.report.cancel"
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </SectionCard>
  );
}

function ReportField({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.field}>
      <Text style={[T.xsStrong, T.mut]}>{label}</Text>
      <Text style={[T.sm, T.ink2]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: P.or2, borderColor: P.chipOnBorder },
  chipText: { ...typography.tab, color: P.ink2 },
  chipTextOn: { color: P.or },
  weekHead: { gap: 10, marginBottom: 12 },
  field: { gap: 2, marginBottom: 10 },
  meta: { marginBottom: 10 },
  start: { alignSelf: 'flex-start' },
  actions: { gap: 8 },
});
