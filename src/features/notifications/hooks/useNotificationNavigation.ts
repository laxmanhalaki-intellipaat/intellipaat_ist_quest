import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NotificationTarget } from '../models/notifications.types';

export function useNotificationNavigation() {
  const navigation = useNavigation();
  return useCallback(
    (target: NotificationTarget) => {
      switch (target.kind) {
        case 'quest':
          return navigation.navigate('Quest', { questId: target.questId });
        case 'assignment':
          return navigation.navigate('Assignment', {
            assignmentId: target.assignmentId,
          });
        case 'programTask':
          return navigation.navigate('ProgramTask', { taskId: target.taskId });
        case 'assessments':
          return navigation.navigate('Main', {
            screen: 'LearnTab',
            params: { screen: 'Assessments' },
          });
        case 'compete':
          return navigation.navigate('Main', {
            screen: 'CompeteTab',
            params: { screen: 'Compete' },
          });
        case 'practice':
          return navigation.navigate('Main', {
            screen: 'PracticeTab',
            params: target.tab ? { tab: target.tab } : undefined,
          });
        case 'programs':
          return navigation.navigate('Main', {
            screen: 'CompeteTab',
            params: { screen: 'Programs' },
          });
        case 'mentor':
          return navigation.navigate('Mentor');
        case 'passport':
          return target.achievementId
            ? navigation.navigate('PassportAchievement', {
                achievementId: target.achievementId,
              })
            : navigation.navigate('Passport');
        case 'progress':
          return navigation.navigate('Main', {
            screen: 'ProgressTab',
            params: target.tab ? { tab: target.tab } : undefined,
          });
        case 'none':
          return undefined;
      }
    },
    [navigation],
  );
}
