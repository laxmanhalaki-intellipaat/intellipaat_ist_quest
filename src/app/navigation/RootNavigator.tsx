import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  AssessmentAttemptScreen,
  AssessmentsScreen,
} from '@features/assessments';
import {
  AccessBlockedScreen,
  ChangePasswordScreen,
  ForgotPasswordScreen,
  OnboardingScreen,
  SignInScreen,
  SsoScreen,
  selectAccessBlocked,
  selectIsLoggedIn,
  useFcmTokenSync,
} from '@features/auth';
import { CodeLabScreen } from '@features/codeLab';
import {
  ContestResultsScreen,
  ContestRoomScreen,
  HackathonScreen,
} from '@features/compete';
import { DocumentViewerScreen, WebPageScreen } from '@features/documents';
import { ExerciseScreen } from '@features/learnPath';
import { MentorScreen, MentorThreadScreen } from '@features/mentor';
import { NotificationsScreen } from '@features/notifications';
import {
  AssignmentScreen,
  QuestScreen,
  SubmissionScreen,
  TopicScreen,
  TopicSetScreen,
} from '@features/practice';
import {
  AccountScreen,
  ProfileScreen,
  selectOnboardingSeen,
} from '@features/profile';
import {
  ProgramDetailScreen,
  ProgramsScreen,
  ProgramTaskScreen,
} from '@features/programs';
import { AchievementScreen, PassportScreen } from '@features/progress';
import { useAppSelector } from '@store/hooks';
import { MainTabNavigator } from './MainTabNavigator';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Signed out → intro slides (first launch) → SignIn, or the SSO link. Signed in but blocked → AccessBlocked.
 * Otherwise the app. Signing in or out swaps the screen set.
 */
export function RootNavigator() {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const blocked = useAppSelector(selectAccessBlocked);
  const onboardingSeen = useAppSelector(selectOnboardingSeen);
  useFcmTokenSync();

  if (!isLoggedIn) {
    return (
      <Stack.Navigator
        initialRouteName={onboardingSeen ? 'SignIn' : 'Onboarding'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen
          name="SignIn"
          component={SignInScreen}
          // after logout, slide back (pop) instead of pushing forward
          options={{ animationTypeForReplace: 'pop' }}
        />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen
          name="Sso"
          component={SsoScreen}
          options={{ gestureEnabled: false }}
        />
      </Stack.Navigator>
    );
  }

  if (blocked) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="AccessBlocked" component={AccessBlockedScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Main" component={MainTabNavigator} />
      <Stack.Screen
        name="CodeLab"
        component={CodeLabScreen}
        // an unsaved run would be lost by an accidental swipe
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="Quest" component={QuestScreen} />
      <Stack.Screen name="Assignment" component={AssignmentScreen} />
      <Stack.Screen name="Topic" component={TopicScreen} />
      <Stack.Screen name="TopicSet" component={TopicSetScreen} />
      <Stack.Screen name="Submission" component={SubmissionScreen} />
      <Stack.Screen name="ContestRoom" component={ContestRoomScreen} />
      <Stack.Screen name="ContestResults" component={ContestResultsScreen} />
      <Stack.Screen name="Hackathon" component={HackathonScreen} />
      <Stack.Screen name="Assessments" component={AssessmentsScreen} />
      <Stack.Screen
        name="AssessmentAttempt"
        component={AssessmentAttemptScreen}
        // timer keeps running: leaving goes through the "Leave the assessment?" dialog
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="Programs" component={ProgramsScreen} />
      <Stack.Screen name="ProgramTask" component={ProgramTaskScreen} />
      <Stack.Screen name="Program" component={ProgramDetailScreen} />
      <Stack.Screen name="LearnExercise" component={ExerciseScreen} />
      <Stack.Screen name="PassportAchievement" component={AchievementScreen} />
      <Stack.Screen name="Mentor" component={MentorScreen} />
      <Stack.Screen name="MentorThread" component={MentorThreadScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Account" component={AccountScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      {/* own name: a screen named like one in the signed-out set keeps the
          intro open after signing in */}
      <Stack.Screen
        name="WelcomeTour"
        component={OnboardingScreen}
        initialParams={{ replay: true }}
      />
      <Stack.Screen name="Passport" component={PassportScreen} />
      <Stack.Screen name="DocumentViewer" component={DocumentViewerScreen} />
      <Stack.Screen name="WebPage" component={WebPageScreen} />
    </Stack.Navigator>
  );
}
