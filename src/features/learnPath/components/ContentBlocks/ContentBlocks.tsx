import React from 'react';
import { CirclePlay, ExternalLink } from 'lucide-react-native';
import { View } from 'react-native';
import { openExternal, openLink } from '@services/links/openLink';
import { makeStyles } from '@theme';
import { Button, Text } from '@ui';
import type { LpContentBlock } from '../../models/learnPath.types';

type Props = { blocks: LpContentBlock[]; testID?: string };

/** The exercise text as paragraphs; links and videos as buttons. */
export function ContentBlocks({
  blocks,
  testID = 'lpExercise.content',
}: Props) {
  const styles = useStyles();
  if (blocks.length === 0) return null;
  return (
    <View style={styles.wrap} testID={testID}>
      {blocks.map((b, i) => {
        if (b.type === 'text')
          return (
            <Text key={i} variant="bodyLarge" color="textBody">
              {b.text}
            </Text>
          );
        if (b.type === 'video')
          return (
            <View key={i} style={styles.btn}>
              <Text variant="caption" color="textSecondary">
                {b.title}
              </Text>
              <Button
                label="Watch video"
                icon={CirclePlay}
                variant="primarySoftOutline"
                size="sm"
                onPress={() => openExternal(b.url)}
                accessibilityLabel={`Watch video: ${b.title}`}
                testID={`lpExercise.video.${i}`}
              />
            </View>
          );
        return (
          <View key={i} style={styles.btn}>
            <Button
              label={b.label}
              icon={ExternalLink}
              variant="outline"
              size="sm"
              onPress={() => openLink(b.url, { title: b.label })}
              testID={`lpExercise.link.${i}`}
            />
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  wrap: { gap: t.space.md },
  btn: { alignItems: 'flex-start', gap: t.space.xs },
}));
