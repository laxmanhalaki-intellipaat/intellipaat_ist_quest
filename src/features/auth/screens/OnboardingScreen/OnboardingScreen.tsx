import React, { useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  FlatList,
  Image,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { onboardingFinished } from '@features/profile';
import { useAppDispatch } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, PagingDots, Text, Touchable } from '@ui';

type Slide = {
  key: string;
  image: ImageSourcePropType;
  title: string;
  text: string;
};

export const SLIDES: Slide[] = [
  {
    key: 'practise',
    image: require('@assets/images/onboard_one.png'),
    title: 'Practise, compete, level up',
    text: 'Solve real coding problems in Code Lab. Every accepted answer earns XP and moves you up the leaderboard.',
  },
  {
    key: 'plan',
    image: require('@assets/images/onboard_two.png'),
    title: 'Know what to do today',
    text: 'A short daily plan and your streak keep you moving, one problem at a time.',
  },
  {
    key: 'passport',
    image: require('@assets/images/onboard_three.png'),
    title: 'A Passport you can trust',
    text: 'Verified skills, contributions and contest results go to your IST Passport automatically.',
  },
];

/** First launch only: three intro slides, then Sign in. Skip ends it at any point. */
export function OnboardingScreen() {
  const styles = useStyles();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  const finish = () => {
    dispatch(onboardingFinished());
    navigation.reset({ index: 0, routes: [{ name: 'SignIn' }] });
  };

  const next = () => {
    if (last) return finish();
    const to = index + 1;
    list.current?.scrollToIndex({ index: to, animated: true });
    setIndex(to);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <SafeAreaView
      style={styles.safe}
      edges={['top', 'bottom']}
      testID="onboarding.screen"
    >
      <View style={styles.top}>
        {last ? null : (
          <Touchable
            onPress={finish}
            accessibilityRole="button"
            style={styles.skip}
            testID="onboarding.skip"
          >
            <Text variant="button" color="textSecondary">
              Skip
            </Text>
          </Touchable>
        )}
      </View>

      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={s => s.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        getItemLayout={(_, i) => ({
          length: width,
          offset: width * i,
          index: i,
        })}
        renderItem={({ item, index: i }) => (
          <View
            style={[styles.slide, { width }]}
            testID={`onboarding.slide.${i}`}
          >
            <Image
              source={item.image}
              style={styles.image}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <Text variant="display" align="center" accessibilityRole="header">
              {item.title}
            </Text>
            <Text
              variant="body"
              color="textSecondary"
              align="center"
              style={styles.text}
            >
              {item.text}
            </Text>
          </View>
        )}
      />

      <View style={styles.bottom}>
        <PagingDots
          count={SLIDES.length}
          index={index}
          testID="onboarding.dots"
        />
        <Button
          label={last ? 'Get started' : 'Next'}
          onPress={next}
          style={styles.button}
          testID="onboarding.next"
        />
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles(t => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  top: {
    height: 48,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: t.layout.screenPaddingX,
  },
  skip: { justifyContent: 'center', paddingHorizontal: t.space.sm },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: t.space.xl,
    gap: t.space.md,
  },
  // artwork is 310 × 310
  image: { width: 280, height: 280, marginBottom: t.space.lg },
  text: { maxWidth: 320 },
  // capped so the button doesn't stretch across tablets
  bottom: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    gap: t.space.xl,
    paddingHorizontal: t.layout.screenPaddingX,
    paddingBottom: t.space.lg,
  },
  button: { height: 50 },
}));
