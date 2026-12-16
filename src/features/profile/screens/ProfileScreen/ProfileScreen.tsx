import React from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronLeft,
  GraduationCap,
  Phone,
  User,
  Users,
} from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles } from '@theme';
import {
  Card,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
  useDevScroll,
} from '@ui';
import { DetailsCard, Field, useBoxTones } from '../../components/DetailsCard';
import { ProfileHero } from '../../components/ProfileHero';
import { useProfile } from '../../hooks/useProfile';

/** Account → My Profile (prototype `profile`): personal and academic details (read only; edits happen in the LMS). */
export function ProfileScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dev = useDevScroll();
  const tones = useBoxTones();
  const x = useProfile();

  let body;
  if (x.loading) {
    body = (
      <>
        <Skeleton height={570} radius={10} testID="profile.loading" />
        <Skeleton height={320} radius={10} />
      </>
    );
  } else if (x.failed || !x.profile) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your profile"
          message={x.error}
          onRetry={x.retry}
          testID="profile.error"
        />
      </Card>
    );
  } else {
    const p = x.profile;
    body = (
      <>
        <ProfileHero
          profile={p}
          onChangePassword={() => navigation.navigate('ChangePassword')}
        />
        <DetailsCard
          title="Personal details"
          icon={User}
          tone={tones.or}
          rows={[
            { label: 'Full name', value: p.fullName },
            { label: 'Date of birth', value: p.personal.dateOfBirth },
            { label: 'Gender', value: p.personal.gender },
            { label: 'Email', value: p.personal.email },
            { label: 'Phone', value: p.personal.phone },
            { label: 'Address', value: p.personal.address },
          ]}
          testID="profile.personal"
        />
        <DetailsCard
          title="Academic details"
          icon={GraduationCap}
          tone={tones.pu}
          right={
            <View style={[styles.tag, styles.tagGr]}>
              <Text variant="chip" color="success">
                Active student
              </Text>
            </View>
          }
          rows={[
            { label: 'Programme', value: p.program },
            { label: 'Batch', value: p.academic.batch },
            { label: 'Section', value: p.section },
            { label: 'Semester', value: p.semesterLabel },
            { label: 'Campus', value: p.academic.campus },
            { label: 'Mentor', value: p.academic.mentor ?? 'Not assigned yet' },
          ]}
          testID="profile.academic"
        />
        {p.guardians.length ? (
          <DetailsCard
            title="Parent / Guardian details"
            icon={Users}
            tone={tones.bl}
            testID="profile.guardians"
          >
            <View style={styles.parents}>
              {p.guardians.map((g, i) => {
                const tone = i % 2 ? tones.pu : tones.bl;
                return (
                  <View key={g.name + g.relation} style={styles.parent}>
                    <View style={styles.parentHead}>
                      <View style={[styles.pa, { backgroundColor: tone.bg }]}>
                        <Text style={[styles.paText, { color: tone.fg }]}>
                          {g.initials}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.parentName}>{g.name}</Text>
                        <Text color="textSecondary" style={styles.relation}>
                          {g.relation}
                        </Text>
                      </View>
                    </View>
                    {[
                      ['Email', g.email],
                      ['Mobile number', g.phone],
                    ].map(([k, v], j) => (
                      <View
                        key={k}
                        style={[styles.pRow, j === 0 && styles.pDivider]}
                      >
                        <Text color="textSecondary" style={styles.pLabel}>
                          {k}
                        </Text>
                        <Text style={styles.pValue} selectable>
                          {v}
                        </Text>
                      </View>
                    ))}
                  </View>
                );
              })}
            </View>
          </DetailsCard>
        ) : null}
        {p.emergency || p.bloodGroup ? (
          <DetailsCard
            title="Emergency contact"
            icon={Phone}
            tone={tones.rd}
            dividers={false}
            rows={
              p.emergency
                ? [
                    { label: 'Name', value: p.emergency.name },
                    { label: 'Relationship', value: p.emergency.relationship },
                    { label: 'Mobile number', value: p.emergency.phone },
                  ]
                : []
            }
            testID="profile.emergency"
          >
            {p.bloodGroup ? (
              <Field
                label="Blood group"
                value={
                  <View style={[styles.tag, styles.tagRd]}>
                    <Text color="danger" style={styles.bloodText}>
                      {p.bloodGroup}
                    </Text>
                  </View>
                }
              />
            ) : null}
          </DetailsCard>
        ) : null}
      </>
    );
  }

  return (
    <Screen
      testID="profile.screen"
      refreshing={x.refreshing}
      onRefresh={x.refresh}
      contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      // prototype .pf-crumb: ‹ Account / My Profile (pinned)
      topBar={
        <View style={styles.crumb}>
          <Touchable
            onPress={navigation.goBack}
            accessibilityRole="link"
            accessibilityLabel="Back to Account"
            hitSlop={10}
            style={styles.crumbLink}
            testID="profile.back"
          >
            <ChevronLeft size={15} color={styles.crumbIcon.color} />
            <Text variant="caption" color="textBody">
              Account
            </Text>
          </Touchable>
          <Text variant="caption" color="textMuted">
            /
          </Text>
          <Text variant="caption" style={styles.crumbHere}>
            My Profile
          </Text>
        </View>
      }
    >
      <View
        style={[
          styles.gap,
          // dev-only: @ui Screen owns the ScrollView, so -devScrollY shifts the content
          dev.contentOffset && {
            transform: [{ translateY: -dev.contentOffset.y }],
          },
        ]}
      >
        <View style={styles.hd}>
          <View>
            <Text variant="display" accessibilityRole="header">
              My Profile
            </Text>
            <Text variant="body" color="textSecondary" style={styles.intro}>
              Your personal and academic details.
            </Text>
          </View>
          {x.profile?.updatedLabel ? (
            <Text variant="caption" color="textSecondary">
              Last updated on {x.profile.updatedLabel}
            </Text>
          ) : null}
        </View>
        {body}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 4 },
  gap: { gap: 20 },
  crumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
  },
  crumbLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  crumbIcon: { color: t.colors.primary },
  crumbHere: { ...t.typography.captionStrong },
  hd: { gap: t.space.lg, marginBottom: 4 },
  intro: { marginTop: 6 },
  tag: {
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  tagGr: { backgroundColor: t.colors.successSoft },
  tagRd: { backgroundColor: t.colors.dangerSoft },
  bloodText: { ...t.typography.chip },
  // .pf-par: bordered box per parent
  parents: { gap: t.space.lg, marginTop: t.space.md },
  parent: {
    paddingVertical: 14,
    paddingHorizontal: t.space.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radii.lg,
  },
  parentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingBottom: t.space.md,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.divider,
  },
  pa: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paText: { ...t.typography.avatar },
  parentName: { ...t.typography.cardTitle },
  relation: { ...t.typography.overline },
  pRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: t.space.md,
  },
  pDivider: { borderBottomWidth: 1, borderBottomColor: t.colors.divider },
  pLabel: { width: 110, ...t.typography.caption },
  pValue: { flex: 1, ...t.typography.bodyStrong },
}));
