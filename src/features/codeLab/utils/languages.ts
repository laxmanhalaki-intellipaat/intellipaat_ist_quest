import type { Language } from '../models/codeLab.types';

/** Fallback labels; the problem's own (server) labels are used when sent. */
export const LANGUAGE_LABEL: Record<Language, string> = {
  python: 'Python 3',
  cpp: 'C++',
  java: 'Java',
  javascript: 'JavaScript',
  c: 'C',
  sql: 'SQL',
};

export const FILE_NAME: Record<Language, string> = {
  python: 'main.py',
  cpp: 'main.cpp',
  java: 'Main.java',
  javascript: 'main.js',
  c: 'main.c',
  sql: 'query.sql',
};
