import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StackActions,
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { featureFlags } from '@config/featureFlags';
import {
  problemSolved,
  problemTried,
  questProgressed,
} from '@features/practice';
import { useAsyncData } from '@hooks/useAsyncData';
import { errorCode, getErrorMessage } from '@services/api';
import { questProblemUrl } from '@services/links/webApp';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { toast } from '@ui';
import { logger } from '@utils/logger';
import { codeLabApi, isFailure, type LabCtx } from '../api/codeLab.api';
import type {
  BottomTab,
  LabOutput,
  Language,
  Submission,
} from '../models/codeLab.types';
import {
  draftChanged,
  draftKey,
  draftReset,
  hintShown,
  languageChanged,
  problemOpened,
  submitted,
} from '../store/codeLab.slice';
import { exitMessage, hintRows, modeLabel, resolveMode } from '../utils/judge';
import { LANGUAGE_LABEL } from '../utils/languages';

/**
 * Route params. problemId is the numeric id or the slug. The context ids are
 * optional: questId (mini quest occurrence, with mode "quest"), contestId
 * (with mode "contest") and assignmentId; without one the problem opens as
 * practice.
 */
type LabParams = {
  problemId: string;
  mode?: 'practice' | 'quest' | 'contest';
  questId?: string;
  contestId?: string;
  assignmentId?: string;
};
type LabRoute = RouteProp<Record<'CodeLab', LabParams>, 'CodeLab'>;

/** Wait after the last keystroke before saving the draft. */
const DRAFT_SAVE_MS = 1500;

const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : null);

/** Context sent on problem, draft, run and submit. */
export function contextOf(p: LabParams): LabCtx {
  const quest = num(p.questId);
  if (p.mode === 'quest' && quest)
    return { context_type: 'mini_quest', context_id: quest };
  const contest = num(p.contestId);
  if (p.mode === 'contest' && contest)
    return { context_type: 'contest', context_id: contest };
  const assignment = num(p.assignmentId);
  if (assignment) return { context_type: 'assignment', context_id: assignment };
  return undefined;
}

/** Code Lab state: problem, draft per language, Run / Submit, hints and exit. */
export function useCodeLab() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { params } = useRoute<LabRoute>();
  const { problemId: routeId, questId } = params;
  const ctx = useMemo(
    () => contextOf(params),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.mode, params.questId, params.contestId, params.assignmentId],
  );
  const ctxKey = JSON.stringify(ctx ?? {});
  const q = useAsyncData(
    () => codeLabApi.getProblem(routeId, ctx),
    [routeId, ctxKey],
  );
  const problem = q.data;
  /** the numeric id once loaded (the route may hold the slug) */
  const problemId = problem?.id ?? routeId;
  const lab = useAppSelector(s => s.codeLab);

  const [bottomTab, setBottomTab] = useState<BottomTab>('output');
  const [output, setOutput] = useState<LabOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customInput, setCustomInput] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const leaving = useRef(false);
  const pendingExit = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  /** server draft revision per language */
  const revisions = useRef<Partial<Record<Language, number>>>({});
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      alive.current = false;
      // flush a draft that was still waiting to be saved
      if (saveTimer.current) clearTimeout(saveTimer.current);
      pendingSave.current?.();
    },
    [],
  );

  // reset the bottom panel when another problem opens
  useEffect(() => {
    setOutput(null);
    setError(null);
    setBottomTab('output');
    revisions.current = {};
  }, [routeId]);

  useEffect(() => {
    if (!problem) return;
    dispatch(
      problemOpened({
        problemId: problem.id,
        tried: problem.submissions.length,
        solved: problem.solved,
      }),
    );
    setCustomInput(c => c || problem.examples[0]?.input || '');
  }, [dispatch, problem]);

  const mode = resolveMode(params.mode, problem ?? {});
  const contest = mode === 'contest';
  const language: Language = !problem
    ? 'python'
    : problem.kind === 'sql'
    ? 'sql'
    : problem.languages.includes(lab.language)
    ? lab.language
    : problem.languages[0] ?? 'python';
  const starter = problem?.starters[language] ?? '';
  const code = lab.drafts[draftKey(problemId, language)] ?? starter;
  const progress = lab.progress[problemId] ?? {
    tried: problem?.submissions.length ?? 0,
    hintsShown: 0,
    solved: problem?.solved ?? false,
  };
  const busy = output?.kind === 'queued' || output?.kind === 'checking';

  // Server draft: load it once per problem + language. A local draft (typed on
  // this device) wins; otherwise the saved one replaces the starter.
  const hasLocal = lab.drafts[draftKey(problemId, language)] !== undefined;
  useEffect(() => {
    if (!featureFlags.mobileCoding) return; // read-only: no editor, no draft
    if (!problem || revisions.current[language] !== undefined) return;
    let cancelled = false;
    codeLabApi
      .getDraft(problem.id, language, ctx)
      .then(d => {
        if (cancelled) return;
        revisions.current[language] = d.revision;
        if (!d.is_starter && !hasLocal) {
          dispatch(
            draftChanged({ problemId: problem.id, language, code: d.code }),
          );
        }
      })
      .catch(e => logger.warn('[codeLab] draft load failed', e));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem, language]);

  /** PUT /quest/drafts with the last revision; 409 → load the newer copy. */
  const saveDraft = useCallback(
    async (pid: string, lang: Language, text: string) => {
      const revision = revisions.current[lang] ?? 0;
      try {
        const r = await codeLabApi.saveDraft(pid, lang, text, revision, ctx);
        revisions.current[lang] = r.revision;
      } catch (e) {
        if (errorCode(e) !== 'qst_conflict') {
          logger.warn('[codeLab] draft save failed', e);
          return;
        }
        try {
          const d = await codeLabApi.getDraft(pid, lang, ctx);
          revisions.current[lang] = d.revision;
          dispatch(
            draftChanged({ problemId: pid, language: lang, code: d.code }),
          );
          if (alive.current) {
            toast.neutral(
              'This code was changed on another device. Loaded the latest copy.',
            );
          }
        } catch (e2) {
          logger.warn('[codeLab] draft reload failed', e2);
        }
      }
    },
    [ctx, dispatch],
  );

  const scheduleSave = useCallback(
    (pid: string, lang: Language, text: string) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const save = () => {
        pendingSave.current = null;
        saveTimer.current = null;
        saveDraft(pid, lang, text);
      };
      pendingSave.current = save;
      saveTimer.current = setTimeout(save, DRAFT_SAVE_MS);
    },
    [saveDraft],
  );

  // Exit: intercept back / swipe / hardware back with the confirm dialog.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', e => {
        // read-only: nothing to lose, leave without the exit dialog
        if (leaving.current || !featureFlags.mobileCoding) return;
        e.preventDefault();
        pendingExit.current = () => navigation.dispatch(e.data.action);
        setExitOpen(true);
      }),
    [navigation],
  );

  const setCode = useCallback(
    (next: string) => {
      dispatch(draftChanged({ problemId, language, code: next }));
      if (problem) scheduleSave(problem.id, language, next);
    },
    [dispatch, language, problemId, problem, scheduleSave],
  );

  const showError = (message: string) => {
    setOutput(null);
    setError(message);
    setBottomTab('error');
  };

  const run = async () => {
    if (!problem || output?.kind === 'running') return;
    const custom =
      problem.allowCustomInput &&
      useCustom &&
      !!customInput &&
      problem.kind !== 'sql';
    setBottomTab('output');
    setOutput({ kind: 'running' });
    setError(null);
    try {
      const result = await codeLabApi.run(
        problem,
        { language, code, input: custom ? customInput : null },
        ctx,
      );
      if (!alive.current) return;
      if (isFailure(result)) showError(result.error);
      else setOutput({ kind: 'run', result, custom });
    } catch (e) {
      if (alive.current) showError(getErrorMessage(e));
    }
  };

  const submit = async () => {
    if (!problem) return;
    if (busy) {
      toast.warning('Still checking your last submission');
      return;
    }
    setBottomTab('output');
    setError(null);
    setOutput({ kind: 'queued' });
    let result;
    try {
      result = await codeLabApi.submit(problem, { language, code }, ctx, s => {
        if (!alive.current) return;
        if (s.status === 'running' && s.tests_total) {
          setOutput({
            kind: 'checking',
            test: Math.min(s.tests_total, (s.tests_passed ?? 0) + 1),
            total: s.tests_total,
          });
        }
      });
    } catch (e) {
      if (alive.current) showError(getErrorMessage(e));
      return;
    }
    if (isFailure(result)) {
      // a compile error still counts as a submission
      dispatch(submitted({ problemId: problem.id, accepted: false }));
      if (alive.current) showError(result.error);
      return;
    }
    // counts even if the student left while it was checking
    dispatch(submitted({ problemId: problem.id, accepted: result.accepted }));
    dispatch(
      result.accepted ? problemSolved(problem.id) : problemTried(problem.id),
    );
    if (result.accepted && mode === 'quest' && questId)
      dispatch(questProgressed(questId));
    if (!alive.current) return;
    const entry: Submission = {
      id: `local-${Date.now()}`,
      accepted: result.accepted,
      language,
      when: 'Just now',
    };
    q.setData(d => ({ ...d, submissions: [entry, ...d.submissions] }));
    setOutput({ kind: 'submit', result });
    if (result.accepted) toast.success('Accepted');
    else toast.error(`${result.verdictLabel}. See the result below`);
    // hints / the editorial may have opened: refresh them quietly
    codeLabApi
      .getProblem(routeId, ctx)
      .then(fresh => {
        if (alive.current) {
          q.setData(d => ({ ...fresh, submissions: d.submissions }));
        }
      })
      .catch(() => undefined);
  };

  const leave = () => {
    leaving.current = true;
    setExitOpen(false);
    const go = pendingExit.current;
    pendingExit.current = null;
    if (go) go();
    else navigation.goBack();
  };

  const nextProblem = async () => {
    let next: string | null = null;
    try {
      next = await codeLabApi.nextProblemId(problemId);
    } catch (e) {
      logger.warn('[codeLab] next problem lookup failed', e);
    }
    leaving.current = true;
    if (next) {
      navigation.dispatch(StackActions.replace('CodeLab', { problemId: next }));
    } else {
      toast.neutral('No more problems to solve right now');
      navigation.goBack();
    }
  };

  return {
    problemId,
    problem,
    loading: q.loading,
    failed: q.failed,
    loadError: q.error,
    retry: q.retry,
    mode,
    contest,
    hintsOff: contest || (problem ? !problem.hintsEnabled : false),
    /** no editor on the phone: read the problem, solve it on the web app */
    readOnly: !featureFlags.mobileCoding,
    modeLabel: modeLabel(mode, problem?.assignmentDue, {
      readOnly: !featureFlags.mobileCoding,
    }),
    /** this problem in the web app, with its context (assignment, contest, quest) */
    webUrl: problem
      ? questProblemUrl(
          problem.slug || problem.id,
          ctx?.context_type && ctx.context_id != null
            ? { type: ctx.context_type, id: ctx.context_id }
            : problem.context.id != null
            ? { type: problem.context.type, id: problem.context.id }
            : null,
        )
      : null,
    language,
    languageLabel: (l: Language) =>
      problem?.languageLabels[l] ?? LANGUAGE_LABEL[l],
    code,
    progress,
    hints: problem
      ? hintRows(problem, {
          tried: progress.tried,
          shownUpTo: progress.hintsShown,
        })
      : [],
    showHint: (step: number) => dispatch(hintShown({ problemId, step })),
    setCode,
    setLanguage: (l: Language) => dispatch(languageChanged(l)),
    bottomTab,
    setBottomTab,
    output,
    error,
    busy,
    clearPanel: () => {
      setError(null);
      if (!busy) setOutput(null);
    },
    customInput,
    setCustomInput,
    useCustom,
    setUseCustom,
    run,
    submit,
    startOver: () => {
      dispatch(draftReset({ problemId, language }));
      if (problem) scheduleSave(problem.id, language, starter);
      setOutput(null);
      setError(null);
      toast.neutral('Back to the starting code');
    },
    askMentor: () => navigation.navigate('Mentor'),
    nextProblem,
    exitOpen,
    exit: exitMessage(mode, {
      busy,
      solved: progress.solved,
      due: problem?.assignmentDue,
    }),
    requestExit: () => setExitOpen(true),
    cancelExit: () => {
      pendingExit.current = null;
      setExitOpen(false);
    },
    leave,
  };
}

export type CodeLab = ReturnType<typeof useCodeLab>;
