import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/** Learn tab stack (keeps the tab bar). */
export type LearnStackParamList = {
  /** skill roadmap: `skillId` (Learn path id) opens that skill, `levelId` one of its levels */
  Learn: { skillId?: string; levelId?: string } | undefined;
  /** Learn XP: rank, leaderboard, XP history, badges */
  LearnXp: { tab?: 'board' | 'xp' } | undefined;
  /** one level of a skill (from a link): its exercises */
  LearnSubject: { subjectId: string; pathId?: number };
};

export type MainTabParamList = {
  TodayTab: undefined;
  LearnTab: NavigatorScreenParams<LearnStackParamList> | undefined;
  PracticeTab:
    | {
        tab?:
          | 'for'
          | 'all'
          | 'topics'
          | 'assignments'
          | 'quests'
          | 'saved'
          | 'submissions';
        /** filters All problems by this Learn skill */
        skillId?: string;
      }
    | undefined;
  CompeteTab: undefined;
  ProgressTab:
    | {
        tab?: 'overview' | 'passport' | 'badges' | 'board' | 'xp' | 'appeals';
      }
    | undefined;
};

/** How a problem was opened in Code Lab: practice, today's quest or a live contest (hints off). */
export type CodeLabMode = 'practice' | 'quest' | 'contest';

export type RootStackParamList = {
  /** First launch only: intro slides before Sign in */
  Onboarding: undefined;
  /** the intro slides again, from Account (ends by going back) */
  WelcomeTour: { replay?: boolean } | undefined;
  /** Logged out: LMS username / email + password */
  SignIn: undefined;
  /** Logged out: Sign in → "Forgot your password?" (emailed code + new password) */
  ForgotPassword: { login?: string } | undefined;
  /** Logged out: opened by the LMS link istquest://sso?token=… */
  Sso: { token?: string; start?: 'today' } | undefined;
  /** Signed in but Quest isn't open for this student (not eligible / paused) */
  AccessBlocked: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  /** full-screen editor for one problem */
  /**
   * problemId = numeric id or slug. Context (sent on problem, draft, run and
   * submit): questId = mini-quest occurrence id, contestId, assignmentId;
   * none → practice.
   */
  CodeLab: {
    problemId: string;
    mode?: CodeLabMode;
    questId?: string;
    contestId?: string;
    assignmentId?: string;
  };
  /** one Mini Quest: window, description, "x/y solved", its problems (each opens Code Lab in quest mode) */
  Quest: { questId: string };
  /** one assignment (task from the mentor): due date, instructions, "x/y solved", its problems (each opens Code Lab with the assignment) */
  /** `backLabel`: where it was opened from (default "Practice") */
  Assignment: { assignmentId: string; backLabel?: string };
  /** one topic: its problem sets */
  Topic: { topicId: string };
  /** one problem set of a topic: its problems */
  TopicSet: { topicId: string; setId: string };
  /** one of the student's submissions: verdict, tests, time, code */
  Submission: { submissionId: string };
  /** live contest room */
  ContestRoom: { contestId: string };
  /** a finished contest: rank, per-problem results, "not final yet" */
  ContestResults: { contestId: string };
  /** hackathon hub: team, milestones, submission, referrals */
  Hackathon: { hackathonId: string };
  /** checkpoints, semester assessments, level tests: its own screen, so it never takes over the Learn tab */
  Assessments: { tab?: 'todo' | 'completed' } | undefined;
  /** timed assessment paper (autosaves, resumes) */
  AssessmentAttempt: { assessmentId: string; diagnostic?: boolean };
  /** in-app PDF / image viewer (services/links/openLink) */
  DocumentViewer: { url: string; kind: 'pdf' | 'image'; title?: string };
  /** an IST web / LMS page in the in-app WebView */
  WebPage: { url: string; title?: string };
  /** all programs + My program: its own flow, not part of Compete */
  Programs: undefined;
  /** one program (GSoC, ICPC, hackathon cohort): apply, stages, milestones, reports, reviews, PRs, interview */
  Program: { programId: string };
  /** one learning-path exercise: reading, video, PDF or quiz (code labs open on the web) */
  LearnExercise: { exerciseId: string; pathId?: number };
  /** one Passport achievement: details, evidence, history */
  PassportAchievement: { achievementId: string };
  /** a program task / PR with its conversation */
  ProgramTask: { taskId: string };
  /** "My mentor": threads, ask a question */
  Mentor: undefined;
  /** one mentor thread (doubt or task) */
  MentorThread: { threadId: string };
  Notifications: undefined;
  /** avatar → account menu */
  Account: undefined;
  Profile: undefined;
  /** Account / My Profile → Change password */
  ChangePassword: undefined;
  Passport: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
