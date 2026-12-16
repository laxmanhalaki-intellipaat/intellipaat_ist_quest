import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, Card, Text, TextField, Touchable, toast } from '@ui';
import { progressApi } from '../../api/progress.api';
import type { BoardPrivacy, LeaderboardRow } from '../../models/progress.types';
import { selectBoardPrivacy } from '../../store/progress.selectors';
import { privacyLoaded } from '../../store/progress.slice';
import { formatXp } from '../../utils/progress';
import { PCheck, Tag, useProto, type TagTone } from '../proto';
import { TabBody } from '../TabBody';

const PODIUM: TagTone[] = ['or', 'pu', 'am'];
const ALIAS_RULE = /^[A-Za-z0-9 ._-]{3,40}$/;

/** What the alias line says, from the server's privacy settings. */
function aliasLine(p: BoardPrivacy): string {
  if (p.aliasStatus === 'pending' && p.pendingAlias)
    return `Your alias “${
      p.pendingAlias
    }” is waiting for staff approval. Until then others see ${
      p.alias ? `“${p.alias}”` : p.optOut ? '“Anonymous student”' : 'your name'
    }.`;
  if (p.aliasStatus === 'rejected' && p.pendingAlias)
    return `Your alias “${p.pendingAlias}” was not approved${
      p.rejectReason ? `: ${p.rejectReason}` : '.'
    } Choose another one, or clear it to use your name.`;
  if (p.alias) return `Others see you as “${p.alias}”.`;
  return 'No alias. Others see your name.';
}

/**
 * Leaderboard tab: the boards the server lists (all-IST XP, campus this
 * week, …), the student's privacy choices (ist-core /rewards/me/privacy)
 * and the chosen board's table.
 */
export function LeaderboardPanel() {
  const styles = useStyles();
  const p = useProto();
  const dispatch = useAppDispatch();
  const cached = useAppSelector(selectBoardPrivacy);
  const [boardId, setBoardId] = useState<string | null>(null);
  const view = useAsyncData(async () => {
    const boards = await progressApi.boards();
    const id = boardId ?? boards[0]?.id ?? null;
    const board = id ? await progressApi.leaderboard(id) : null;
    return { boards, board };
  }, [boardId]);
  const privacyReq = useAsyncData(() => progressApi.privacy());
  useEffect(() => {
    if (privacyReq.data) dispatch(privacyLoaded(privacyReq.data));
  }, [privacyReq.data, dispatch]);
  const privacy = cached ?? privacyReq.data;
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [aliasText, setAliasText] = useState('');

  const save = async (
    body: { optOut: boolean; alias?: string },
    done: string,
  ) => {
    setSaving(true);
    try {
      const next = await progressApi.savePrivacy(body);
      dispatch(privacyLoaded(next));
      toast.neutral(done, { placement: 'aboveTabBar' });
      view.refresh();
      return true;
    } catch (e) {
      toast.error(getErrorMessage(e), { placement: 'aboveTabBar' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleHidden = (on: boolean) => {
    if (!privacy || saving) return;
    save(
      { optOut: on },
      on
        ? 'Others now see you as “Anonymous student”. You still see your own rank'
        : 'Others see you on the boards again',
    );
  };

  const startEdit = () => {
    if (!privacy) return;
    setAliasText(
      (privacy.aliasStatus === 'pending' || privacy.aliasStatus === 'rejected'
        ? privacy.pendingAlias
        : privacy.alias) ?? '',
    );
    setEditing(true);
  };
  const aliasTrim = aliasText.trim();
  const aliasError =
    aliasTrim && !ALIAS_RULE.test(aliasTrim)
      ? 'Use 3–40 letters, digits, spaces, . _ -'
      : undefined;
  const saveAlias = async () => {
    if (!privacy || aliasError) return;
    const ok = await save(
      { optOut: privacy.optOut, alias: aliasTrim },
      aliasTrim
        ? 'Alias sent. Staff approve it before others see it'
        : 'Alias removed. Others see your name',
    );
    if (ok) setEditing(false);
  };

  const rowView = (r: LeaderboardRow, alone = false) => (
    <View
      key={`${r.rank}-${r.name}`}
      style={[
        styles.lb,
        r.isMe ? styles.you : p.divider,
        alone && styles.meApart,
      ]}
      accessible
      accessibilityLabel={`Rank ${r.rank}, ${r.isMe ? 'you' : r.name}, ${r.xp}`}
      testID={r.isMe ? 'progress.board.me' : `progress.board.row.${r.rank}`}
    >
      <View style={styles.rank}>
        {r.rank <= 3 && !r.isMe ? (
          <Tag label={String(r.rank)} tone={PODIUM[r.rank - 1]} />
        ) : (
          <Text variant={r.isMe ? 'bodyStrong' : 'body'}>{r.rank}</Text>
        )}
      </View>
      <View style={[p.sp, styles.nm]}>
        <View style={styles.av}>
          <Text style={styles.avText}>{r.initials}</Text>
        </View>
        <Text variant={r.isMe ? 'bodyStrong' : 'body'} style={styles.name}>
          {r.isMe ? `${r.name} (you)` : r.name}
        </Text>
      </View>
      <Text variant={r.isMe ? 'bodyStrong' : 'body'} style={styles.num}>
        {formatXp(r.xp)}
      </Text>
    </View>
  );

  const boards = view.data?.boards ?? [];
  const current = view.data?.board?.boardId ?? boardId;

  return (
    <View>
      {boards.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          testID="progress.board.scope"
        >
          {boards.map(b => {
            const on = b.id === current;
            return (
              <Touchable
                key={b.id}
                onPress={() => setBoardId(b.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                feedback="none"
                style={[styles.chip, on && styles.chipOn]}
                testID={`progress.board.scope.${b.id}`}
              >
                <Text variant="label" color={on ? 'primary' : 'textBody'}>
                  {b.title}
                </Text>
              </Touchable>
            );
          })}
        </ScrollView>
      ) : null}
      {privacy ? (
        <View style={styles.checks} testID="progress.board.privacy">
          <PCheck
            label="Hide my name from other students"
            checked={privacy.optOut}
            onChange={toggleHidden}
            testID="progress.board.hide"
          />
          <View style={styles.indent}>
            <Text
              variant="caption"
              color={
                privacy.aliasStatus === 'rejected' ? 'danger' : 'textSecondary'
              }
              testID="progress.board.aliasLine"
            >
              {aliasLine(privacy)}
            </Text>
            {editing ? (
              <View style={styles.aliasEdit}>
                <TextField
                  label="Alias (optional)"
                  value={aliasText}
                  onChangeText={setAliasText}
                  maxLength={40}
                  autoCapitalize="none"
                  autoCorrect={false}
                  error={aliasError}
                  placeholder="Leave empty to use your name"
                  testID="progress.board.aliasInput"
                />
                <View style={styles.aliasBtns}>
                  <Button
                    label="Cancel"
                    variant="outline"
                    size="sm"
                    onPress={() => setEditing(false)}
                    testID="progress.board.aliasCancel"
                  />
                  <Button
                    label="Save alias"
                    size="sm"
                    loading={saving}
                    disabled={!!aliasError}
                    onPress={saveAlias}
                    testID="progress.board.aliasSave"
                  />
                </View>
              </View>
            ) : (
              <Touchable
                onPress={startEdit}
                accessibilityRole="button"
                style={styles.aliasLink}
                testID="progress.board.alias"
              >
                <Text variant="label" color="primary">
                  {privacy.alias || privacy.pendingAlias
                    ? 'Change alias'
                    : 'Set an alias'}
                </Text>
              </Touchable>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.checks} />
      )}
      <TabBody
        state={view}
        isEmpty={v => !v.board || (v.board.rows.length === 0 && !v.board.me)}
        empty={{
          icon: Trophy,
          title: 'Nobody is ranked yet',
          message: 'Solve problems and finish quests to get on the board.',
        }}
        errorTitle="Couldn't load the leaderboard"
        testID="progress.board"
      >
        {({ board: b }) =>
          b ? (
            <Card clip>
              <View style={[styles.lb, styles.head]}>
                <Text
                  variant="caption"
                  color="textSecondary"
                  style={styles.rank}
                >
                  Rank
                </Text>
                <Text variant="caption" color="textSecondary" style={p.sp}>
                  Student
                </Text>
                <Text
                  variant="caption"
                  color="textSecondary"
                  style={styles.num}
                >
                  {b.valueLabel}
                </Text>
              </View>
              {b.rows.map(r => rowView(r))}
              {b.me ? rowView(b.me, b.rows.length > 0) : null}
              <Text variant="caption" color="textSecondary" style={styles.foot}>
                {b.final ? 'Final.' : 'Provisional until the period ends.'} If
                two students tie, whoever got there first ranks higher.
                {b.updated ? ` ${b.updated}.` : ''}
              </Text>
            </Card>
          ) : null
        }
      </TabBody>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  chips: { gap: 8 },
  /** `.chip` / `.chip.on` */
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: t.colors.primarySoft,
    borderColor: t.isDark ? t.colors.primary : '#F6C7AC',
  },
  checks: { marginTop: 10, marginBottom: 14, gap: 6 },
  indent: { marginLeft: 30, gap: 4 },
  aliasLink: { alignSelf: 'flex-start', paddingVertical: 4 },
  aliasEdit: { gap: 8, marginTop: 4 },
  aliasBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  /** the student's own row, below a top list they're not in */
  meApart: { borderTopWidth: 2, borderTopColor: t.colors.border },
  /** `.lb`: 44 · 1fr · 110 columns, gap 12, 12 / 16 padding */
  lb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: t.layout.cardPaddingX,
  },
  head: { paddingVertical: 12 },
  rank: { width: 44 },
  num: { width: 110, textAlign: 'right', fontVariant: ['tabular-nums'] },
  nm: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  name: { flexShrink: 1 },
  /** `.lb.you`: peach fill with a 3 pt orange left edge */
  you: {
    backgroundColor: t.colors.primarySoft,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.primary,
    paddingLeft: t.layout.cardPaddingX - 3,
  },
  /** `.av` in the final skin: soft grey disc with a hairline border */
  av: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: t.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avText: { ...t.typography.initials },
  foot: {
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
  },
}));
