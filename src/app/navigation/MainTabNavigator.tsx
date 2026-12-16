import React, { useEffect } from 'react';
import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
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
import { AssessmentsScreen } from '@features/assessments';
import { selectStartAt, startConsumed } from '@features/auth';
import { CompeteScreen } from '@features/compete';
import { LearnPathScreen, SubjectScreen } from '@features/learnPath';
import { fetchMentor } from '@features/mentor';
import { fetchNotifications } from '@features/notifications';
import { PracticeScreen } from '@features/practice';
import { ProgramsScreen } from '@features/programs';
import { ProgressScreen } from '@features/progress';
import { LearnScreen } from '@features/skills';
import { TodayScreen } from '@features/today';
import { useAppDispatch, useAppSelector } from '@store';
import { makeStyles, sizes, useTheme } from '@theme';
import { Badge, Text } from '@ui';
import { AppHeader } from './AppHeader';
import type {
  CompeteStackParamList,
  LearnStackParamList,
  MainTabParamList,
} from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const LearnStack = createNativeStackNavigator<LearnStackParamList>();
const CompeteStack = createNativeStackNavigator<CompeteStackParamList>();

/** Learn tab: skill roadmap → Assessments (prototype sidebar group PRACTISE). */
function LearnStackNavigator() {
  return (
    <LearnStack.Navigator screenOptions={{ headerShown: false }}>
      <LearnStack.Screen name="Learn" component={LearnScreen} />
      <LearnStack.Screen name="Assessments" component={AssessmentsScreen} />
      <LearnStack.Screen name="LearnPath" component={LearnPathScreen} />
      <LearnStack.Screen name="LearnSubject" component={SubjectScreen} />
    </LearnStack.Navigator>
  );
}

/** Compete tab: contests + hackathons → Programs (prototype sidebar group COMPETE). */
function CompeteStackNavigator() {
  return (
    <CompeteStack.Navigator screenOptions={{ headerShown: false }}>
      <CompeteStack.Screen name="Compete" component={CompeteScreen} />
      <CompeteStack.Screen name="Programs" component={ProgramsScreen} />
    </CompeteStack.Navigator>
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

/** After an SSO welcome where the student chose "Find my level first". */
/** Header dots need mentor threads + notifications before those screens open. */
function useHeaderBadges() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(fetchMentor());
    dispatch(fetchNotifications());
  }, [dispatch]);
}

function useStartChoice() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const startAt = useAppSelector(selectStartAt);
  useEffect(() => {
    if (!startAt) return;
    if (startAt === 'diagnostic') navigation.navigate('Diagnostic');
    dispatch(startConsumed());
  }, [dispatch, navigation, startAt]);
}

const renderHeader = () => <AppHeader />;

/** Phone layout of the prototype: 5 plain-word sections in a bottom tab bar. */
export function MainTabNavigator() {
  const { colors, layout } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  useStartChoice();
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
        options={tab('Learn', BookOpen)}
      />
      <Tab.Screen
        name="PracticeTab"
        component={PracticeScreen}
        options={tab('Practice', Code2)}
      />
      <Tab.Screen
        name="CompeteTab"
        component={CompeteStackNavigator}
        options={tab('Compete', Trophy)}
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
