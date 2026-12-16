import {
  Code,
  GitBranch,
  Layers,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import type { ProgramIcon } from '../models/programs.types';

/** Prototype icon set: git (branch), trophy, target, layers, code. */
export const PROGRAM_ICONS: Record<ProgramIcon, LucideIcon> = {
  git: GitBranch,
  trophy: Trophy,
  target: Target,
  layers: Layers,
  code: Code,
};
