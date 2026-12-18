import type { LinkingOptions } from '@react-navigation/native';
import { Linking, Platform, Settings } from 'react-native';
import { DEEP_LINK_SCHEME } from '@config/constants';
import type { RootStackParamList } from './types';

/**
 * istquest://sso?token=… — the IST LMS "IST Quest" link (only while signed out:
 * the signed-in navigator has no Sso screen, so the link just opens the app).
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [DEEP_LINK_SCHEME],
  /**
   * Dev builds on iOS: `xcrun simctl launch <device> com.intellipaat.istquest
   * -devUrl istquest://today` opens that link on launch (launch args land in
   * NSUserDefaults). Used for screenshot / QA scripts, since `simctl openurl`
   * stops at an "Open in IST Quest?" prompt on a headless simulator.
   */
  async getInitialURL() {
    if (__DEV__ && Platform.OS === 'ios') {
      try {
        const devUrl: unknown = Settings.get('devUrl');
        if (typeof devUrl === 'string' && devUrl) return devUrl;
      } catch {
        // no SettingsManager (Jest)
      }
    }
    return Linking.getInitialURL();
  },
  config: {
    screens: {
      Onboarding: 'welcome',
      SignIn: 'signin',
      Sso: 'sso',
      Main: {
        screens: {
          TodayTab: 'today',
          LearnTab: {
            screens: {
              Learn: 'learn',
              Assessments: 'assessments',
              LearnPath: 'learnpath',
              LearnSubject: 'learnpath/subjects/:subjectId',
            },
          },
          PracticeTab: 'practice',
          CompeteTab: {
            screens: {
              Compete: 'compete',
              // istquest://github: GitHub's return after "Connect GitHub"
              Programs: { path: 'programs', alias: ['github'] },
            },
          },
          ProgressTab: 'progress',
        },
      },
      Diagnostic: 'diagnostic',
      CodeLab: 'lab/:problemId',
      Quest: 'quests/:questId',
      Assignment: 'assignments/:assignmentId',
      ContestRoom: 'contests/:contestId/room',
      ContestResults: 'contests/:contestId/results',
      Hackathon: 'hackathons/:hackathonId',
      AssessmentAttempt: 'assessments/:assessmentId',
      ProgramTask: 'programs/tasks/:taskId',
      Program: 'programs/:programId',
      LearnExercise: 'learnpath/exercises/:exerciseId',
      PassportAchievement: 'passport/achievements/:achievementId',
      Mentor: 'mentor',
      MentorThread: 'mentor/:threadId',
      Notifications: 'notifications',
      Account: 'account',
      Profile: 'account/profile',
      Passport: 'passport',
    },
  },
};
