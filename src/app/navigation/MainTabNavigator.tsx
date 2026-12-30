import React, { useEffect } from 'react';
import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  BookOpen,
  ChartColumn,
  Code2,
  House,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompeteScreen } from '@features/compete';
import { LearnScreen, LearnXpScreen, SubjectScreen } from '@features/learnPath';
import { fetchMentor } from '@features/mentor';
import { fetchNotifications } from '@features/notifications';
import { PracticeScreen } from '@features/practice';
import { ProgressScreen } from '@features/progress';
import { TodayScreen } from '@features/today';
import { useAppDispatch } from '@store';
import { makeStyles, sizes, useTheme } from '@theme';
import { Badge, Text } from '@ui';
import { AppHeader } from './AppHeader';
import type { LearnStackParamList, MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const LearnStack = createNativeStackNavigator<LearnStackParamList>();

/** Learn tab: skills and their levels, Learn XP, and one level from a link. */
function LearnStackNavigator() {
  return (
    <LearnStack.Navigator screenOptions={{ headerShown: false }}>
      <LearnStack.Screen name="Learn" component={LearnScreen} />
      <LearnStack.Screen name="LearnXp" component={LearnXpScreen} />
      <LearnStack.Screen name="LearnSubject" component={SubjectScreen} />
    </LearnStack.Navigator>
  );
}

type IconProps = {
  icon: LucideIcon;
  focused: boolean;
  color: string;
  badge?: number;
};

/** Icon with the orange pill behind it when active, and an optional count badge. */
function TabIcon({ icon: Icon, focused, color, badge = 0 }: IconProps) {
  const styles = useStyles();
  return (
    <View style={[styles.pill, focused && styles.pillActive]}>
      <Icon color={color} size={22} strokeWidth={focused ? 2.1 : 1.8} />
      <Badge count={badge} style={styles.badge} />
    </View>
  );
}

const tab = (
  title: string,
  icon: LucideIcon,
  badge?: number,
): BottomTabNavigationOptions => ({
  title,
  tabBarButtonTestID: `tab.${title.toLowerCase()}`,
  tabBarIcon: ({ focused, color }) => (
    <TabIcon icon={icon} focused={focused} color={color} badge={badge} />
  ),
  tabBarLabel: ({ focused, color }) => (
    <Text variant={focused ? 'tabLabelActive' : 'tabLabel'} style={{ color }}>
      {title}
    </Text>
  ),
  tabBarAccessibilityLabel: badge ? `${title}, ${badge} new` : title,
});

/** Header dots need mentor threads + notifications before those screens open. */
function useHeaderBadges() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(fetchMentor());
    dispatch(fetchNotifications());
  }, [dispatch]);
}

const renderHeader = () => <AppHeader />;
const renderLearnHeader = () => <AppHeader title="Learn" />;
const renderCompeteHeader = () => <AppHeader title="Compete" />;

/** Phone layout of the prototype: 5 plain-word sections in a bottom tab bar. */
export function MainTabNavigator() {
  const { colors, layout } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  useHeaderBadges();

  return (
    <Tab.Navigator
      screenOptions={{
        header: renderHeader,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: [
          styles.bar,
          { height: layout.tabBarHeight + insets.bottom },
        ],
        tabBarItemStyle: styles.item,
        tabBarIconStyle: styles.iconSlot,
      }}
    >
      <Tab.Screen
        name="TodayTab"
        component={TodayScreen}
        options={tab('Today', House)}
      />
      <Tab.Screen
        name="LearnTab"
        component={LearnStackNavigator}
        options={{ ...tab('Learn', BookOpen), header: renderLearnHeader }}
      />
      <Tab.Screen
        name="PracticeTab"
        component={PracticeScreen}
        options={tab('Practice', Code2)}
      />
      <Tab.Screen
        name="CompeteTab"
        component={CompeteScreen}
        options={{ ...tab('Compete', Trophy), header: renderCompeteHeader }}
      />
      <Tab.Screen
        name="ProgressTab"
        component={ProgressScreen}
        options={tab('Progress', ChartColumn)}
      />
    </Tab.Navigator>
  );
}

const useStyles = makeStyles(t => ({
  bar: {
    backgroundColor: t.colors.surface,
    borderTopColor: t.colors.border,
    borderTopWidth: t.layout.hairline,
    paddingTop: t.space.sm,
  },
  item: { gap: t.space.xs },
  iconSlot: { width: sizes.tabPillWidth, height: sizes.tabPillHeight },
  pill: {
    width: sizes.tabPillWidth,
    height: sizes.tabPillHeight,
    borderRadius: sizes.tabPillHeight / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: t.colors.tabActiveBg },
  badge: { position: 'absolute', top: -6, right: 4 },
}));
