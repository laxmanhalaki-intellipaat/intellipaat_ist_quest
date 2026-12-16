import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text, toast } from '@ui';
import { CloseX, DialogFrame } from '../DialogFrame';
import { PButton, PCheck, useProto } from '../proto';

type Props = {
  visible: boolean;
  title: string;
  rules: string[];
  /** the attempt is being started on the server */
  starting?: boolean;
  onClose: () => void;
  onStart: () => void;
};

/** "Before you start" (prototype `astart` / `ago2`). */
export function StartRulesDialog({
  visible,
  title,
  rules,
  starting = false,
  onClose,
  onStart,
}: Props) {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (visible) setReady(false);
  }, [visible]);

  return (
    <DialogFrame visible={visible} onClose={onClose} testID="assess.rules">
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={p.row}>
          <View style={p.sp}>
            <Text variant="caption" color="textSecondary">
              Before you start
            </Text>
            <Text variant="headline">{title}</Text>
          </View>
          <CloseX onPress={onClose} testID="assess.rules.close" />
        </View>
        <View style={styles.list}>
          {rules.map((rule, i) => (
            <View key={rule} style={[styles.rule, i > 0 && p.divider]}>
              <View style={styles.tick}>
                <Check size={14} color={colors.success} strokeWidth={2.6} />
              </View>
              <Text variant="bodyLarge" style={p.sp}>
                {rule}
              </Text>
            </View>
          ))}
        </View>
        <PCheck
          label="I'm ready and understand these rules"
          checked={ready}
          onChange={setReady}
          testID="assess.rules.ready"
        />
        <PButton
          label="Start now"
          variant="p"
          wide
          loading={starting}
          style={styles.start}
          onPress={() =>
            ready
              ? onStart()
              : toast.warning('Please tick the box to start', {
                  placement: 'bottom',
                })
          }
          testID="assess.rules.start"
        />
      </ScrollView>
    </DialogFrame>
  );
}

const useStyles = makeStyles(t => ({
  pad: { padding: 24 },
  list: { marginVertical: 14 },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.successSoft,
  },
  start: { marginTop: 12 },
}));
