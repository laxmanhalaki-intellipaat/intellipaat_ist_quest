import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { TodayTarget } from '../models/today.types';

/** Maps a Today action target to its screen. */
export function useTodayNavigation() {
  const navigation = useNavigation();
  return useCallback(
    (target: TodayTarget) => {
      switch (target.kind) {
        case 'quest':
          return navigation.navigate('Quest', { questId: target.questId });
        case 'problem':
          return navigation.navigate('CodeLab', {
            problemId: target.problemId,
          });
        case 'assignment':
          return navigation.navigate('Assignment', {
            assignmentId: target.assignmentId,
          });
        case 'mentor':
          return navigation.navigate('Mentor');
        case 'contestRoom':
          return navigation.navigate('ContestRoom', {
            contestId: target.contestId,
          });
        case 'programs':
          return navigation.navigate('Programs');
        case 'assessments':
          return navigation.navigate('Assessments');
        case 'practice':
          // always name the tab: Practice otherwise stays on the last one used
          return navigation.navigate('Main', {
            screen: 'PracticeTab',
            params: { tab: target.tab ?? 'for' },
          });
        case 'learn':
          return navigation.navigate('Main', {
            screen: 'LearnTab',
            params: { screen: 'Learn', params: { skillId: target.skillId } },
          });
      }
    },
    [navigation],
  );
}
