import React from 'react';
import {
  Camera,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Avatar, Button, Card, Text, Touchable } from '@ui';
import type { StudentProfile } from '../../models/profile.types';

type Props = {
  profile: StudentProfile;
  /** camera badge; hidden when not passed */
  onChangePhoto?: () => void;
  onChangePassword: () => void;
  /** Edit profile button; hidden when not passed */
  onEdit?: () => void;
};

/**
 * Prototype `.pf-side`: purple band, 104 pt avatar with a white ring, name,
 * programme · section, Sem tag + roll no, Joined / Campus / Blood group, the
 * actions and the contact lines.
 */
export function ProfileHero({
  profile: p,
  onChangePhoto,
  onChangePassword,
  onEdit,
}: Props) {
  const styles = useStyles();
  const { colors, gradients } = useTheme();
  const joined = /^\d{4}/.exec(p.academic.batch)?.[0] ?? '—';
  const city = p.academic.campus.replace(/^IST\s+/, '');
  const contacts: [LucideIcon, string][] = [
    [Mail, p.personal.email],
    [Phone, p.personal.phone],
    [MapPin, `${p.academic.campus} campus`],
  ];
  return (
    <Card clip testID="profile.hero">
      <View style={styles.band} />
      <View style={styles.body}>
        <View style={styles.avatarRing}>
          <Avatar
            name={p.fullName}
            initials={p.initials}
            size={96}
            gradient={gradients.avatarPrimary}
            imageUrl={p.avatarUrl}
            testID="profile.avatar"
          />
          {onChangePhoto ? (
            <Touchable
              onPress={onChangePhoto}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              hitSlop={8}
              style={styles.camera}
              testID="profile.photo"
            >
              <Camera size={15} color={colors.textBody} />
            </Touchable>
          ) : null}
        </View>
        <Text variant="headline" style={styles.name} accessibilityRole="header">
          {p.fullName}
        </Text>
        <Text variant="body" color="textSecondary" align="center">
          {p.program} · Section {p.section}
        </Text>
        <View style={styles.tags}>
          <View style={styles.sem}>
            <Text variant="chip" color="secondary">
              {p.semesterLabel.replace(/^Semester\b/, 'Sem')}
            </Text>
          </View>
          <Text variant="caption" color="textBody">
            Roll no. {p.rollNo}
          </Text>
        </View>

        <View style={styles.mini}>
          {[
            [joined, 'Joined'],
            [city, 'Campus'],
            [p.bloodGroup ?? '—', 'Blood group'],
          ].map(([v, k], i) => (
            <View key={k} style={[styles.miniCell, i > 0 && styles.miniSep]}>
              <Text variant="bodyStrong" align="center" numberOfLines={1}>
                {v}
              </Text>
              <Text color="textSecondary" style={styles.small}>
                {k}
              </Text>
            </View>
          ))}
        </View>

        {onEdit ? (
          <Button
            label="Edit profile"
            icon={Pencil}
            onPress={onEdit}
            style={styles.wide}
            testID="profile.edit"
          />
        ) : null}
        <Button
          label="Change password"
          variant="primaryOutline"
          icon={Lock}
          onPress={onChangePassword}
          style={[styles.wide, onEdit ? styles.mt10 : null]}
          testID="profile.changePassword"
        />

        <View style={styles.contacts}>
          {contacts.map(([Icon, text]) => (
            <View key={text} style={styles.contact}>
              <Icon size={17} color={colors.textSecondary} />
              <Text color="textBody" style={styles.contactText} selectable>
                {text}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  // .pf-band: 92 high, #5B55DD (+ a soft wave image in the prototype)
  band: { height: 92, backgroundColor: '#5B55DD' },
  body: {
    alignItems: 'center',
    paddingHorizontal: t.layout.cardPaddingX,
    paddingBottom: t.layout.cardPaddingY,
  },
  // .pf-av: 104 incl. a 4 pt white ring, overlapping the band by 58
  avatarRing: {
    marginTop: -58,
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 4,
    borderColor: t.colors.surface,
    backgroundColor: t.colors.surface,
    boxShadow: '0px 4px 14px rgba(16, 24, 40, 0.15)',
  },
  camera: {
    position: 'absolute',
    right: -4,
    bottom: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  name: { marginTop: 14, marginBottom: t.space.xs },
  tags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  sem: {
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
    justifyContent: 'center',
    backgroundColor: t.colors.secondarySoft,
  },
  // .pf-mini: 3 cells in a 1px line box, r10
  mini: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    marginVertical: 18,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radii.lg,
  },
  miniCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: t.space.xs,
  },
  miniSep: { borderLeftWidth: 1, borderLeftColor: t.colors.border },
  small: { ...t.typography.caption, marginTop: 3 },
  wide: { alignSelf: 'stretch' },
  mt10: { marginTop: 10 },
  // .pf-ct: divider above, 14 between lines, 13.5 pt text
  contacts: {
    alignSelf: 'stretch',
    gap: 14,
    marginTop: 18,
    paddingTop: t.space.lg,
    borderTopWidth: 1,
    borderTopColor: t.colors.divider,
  },
  contact: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
  contactText: { ...t.typography.body },
}));
