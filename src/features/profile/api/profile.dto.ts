/** Mock-only (no IST API yet): fees, tickets and password info for Account. */
export type AccountDto = {
  fee_due?: { amount: number; currency: string; due_date: string } | null;
  dues_count?: number | null;
  password_changed_at?: string | null;
  open_tickets?: number | null;
};

/** ist_user.php?type=checkIstUser → data.student */
export type IstStudentDto = {
  user_id: number | string;
  name: string;
  first_name?: string | null;
  last_name?: string | null;
  email: string;
  avatar_url?: string | null;
  roll_number?: string | null;
  batch?: string | null; // "2022-26"
  section?: string | null;
  college?: { id: number; name: string; university?: string | null } | null;
  current_semester?: { id: number; name: string } | null;
  classes?:
    | {
        id: number;
        name: string;
        college_id?: number | null;
        semester?: { id: number; name: string } | null;
      }[]
    | null;
  has_learning_path?: boolean | null;
};

/** ist_user.php?type=checkIstUser → data */
export type CheckIstUserDto = {
  is_ist: boolean;
  user_type: 'ist' | 'normal' | string;
  student: IstStudentDto | null;
};

/** ist_user.php?type=getProfile → data (learnpath_standing is null off-path) */
export type ProfileDto = IstStudentDto & {
  learnpath_standing?: {
    rank: number;
    totalStudents: number;
    score: number;
    levelNumber?: number | null;
    levelTitle?: string | null;
  } | null;
};

/**
 * Fields the prototype's My Profile shows that getProfile doesn't send yet.
 * TODO(api): confirm names with the profile API.
 */
export type ProfileExtrasDto = {
  /** ISO date the record last changed */
  updated_at?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  phone?: string | null;
  address?: string | null;
  mentor_name?: string | null;
  blood_group?: string | null;
  guardians?: Array<{
    name: string;
    relation: string;
    email?: string | null;
    phone?: string | null;
  }> | null;
  emergency_contact?: {
    name: string;
    relationship: string;
    phone: string;
  } | null;
};
