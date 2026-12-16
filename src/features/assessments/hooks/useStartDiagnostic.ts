import { useCallback, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { getErrorMessage } from '@services/api';
import { useAppDispatch } from '@store/hooks';
import { toast } from '@ui';
import { assessmentsApi } from '../api/assessments.api';
import { attemptLoaded } from '../store/assessments.slice';

/**
 * "Find my level": starts (or resumes) the diagnostic on the server, then
 * opens it in the timed attempt screen like any assessment.
 */
export function useStartDiagnostic() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const [starting, setStarting] = useState(false);
  const start = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    try {
      const { assessmentId, session } = await assessmentsApi.startDiagnostic();
      dispatch(
        attemptLoaded({
          id: assessmentId,
          attemptId: session.attemptId,
          endsAt: session.endsAt,
          answers: session.answers,
          submitted: session.submitted,
          now: Date.now(),
        }),
      );
      navigation.navigate('AssessmentAttempt', {
        assessmentId,
        diagnostic: true,
      });
    } catch (e) {
      toast.error(getErrorMessage(e), { placement: 'bottom' });
    } finally {
      setStarting(false);
    }
  }, [starting, dispatch, navigation]);
  return { start, starting };
}
