import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles } from '@theme';
import {
  Avatar,
  Card,
  ErrorState,
  HeaderBar,
  Screen,
  Skeleton,
  Text,
} from '@ui';
import { InfoSection } from '../../components/InfoSection';
import { useProfile } from '../../hooks/useProfile';

/**
 * Account → My profile: personal and academic details, emergency contact.
 * Read only (no edit API yet, so the design's "Edit" is not shown).
 */
export function ProfileScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const x = useProfile();

  let body;
  if (x.loading) {
    body = (
      <>
        <Skeleton
          width={96}
          height={96}
          radius={48}
          style={styles.center}
          testID="profile.loading"
        />
        <Skeleton height={330} radius={16} />
        <Skeleton height={400} radius={16} />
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
    const emergency = [
      ...(p.emergency
        ? [
            {
              label: 'Name',
              value: p.emergency.relationship
                ? `${p.emergency.name} (${p.emergency.relationship})`
                : p.emergency.name,
            },
            { label: 'Mobile', value: p.emergency.phone },
          ]
        : []),
      ...(p.bloodGroup ? [{ label: 'Blood group', value: p.bloodGroup }] : []),
    ];
    body = (
      <>
        <View style={styles.hero} testID="profile.hero">
          <View style={styles.ring}>
            <Avatar name={p.fullName} initials={p.initials} size={88} />
          </View>
          <Text variant="title" style={styles.centerText}>
            {p.fullName}
          </Text>
          <Text variant="body" color="textSecondary">
            Roll no. {p.rollNo}
          </Text>
        </View>
        <InfoSection
          title="Personal details"
          rows={[
            { label: 'Full name', value: p.fullName },
            { label: 'Date of birth', value: p.personal.dateOfBirth },
            { label: 'Email', value: p.personal.email },
            { label: 'Phone', value: p.personal.phone },
            { label: 'Address', value: p.personal.address },
          ]}
          testID="profile.personal"
        />
        <InfoSection
          title="Academic details"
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
        {emergency.length ? (
          <InfoSection
            title="Emergency contact"
            rows={emergency}
            testID="profile.emergency"
          />
        ) : null}
      </>
    );
  }

  return (
    <Screen
      testID="profile.screen"
      header={
        <HeaderBar
          variant="page"
          title="My profile"
          onBack={navigation.goBack}
          testID="profile.header"
        />
      }
      refreshing={x.refreshing}
      onRefresh={x.refresh}
      contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      {body}
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { gap: t.space.xl, paddingTop: t.space.xl },
  hero: { alignItems: 'center', gap: 2 },
  // white ring around the avatar
  ring: {
    padding: 4,
    borderRadius: 52,
    backgroundColor: t.colors.surface,
    marginBottom: t.space.md,
    ...t.shadows.card,
  },
  center: { alignSelf: 'center' },
  centerText: { textAlign: 'center' },
}));
