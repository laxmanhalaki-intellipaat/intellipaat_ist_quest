export type StudentProfile = {
  fullName: string;
  /** Edit Profile prefill: first_name / last_name when sent, else split from the name */
  firstName: string;
  lastName: string;
  initials: string;
  avatarUrl: string | null;
  program: string; // class ("B.Tech AI & ML") or college
  section: string;
  /** "Semester 3", or "—" */
  semesterLabel: string;
  rollNo: string;
  personal: {
    dateOfBirth: string; // "14 March 2007"
    gender: string;
    email: string;
    phone: string;
    address: string;
  };
  /** Edit Profile prefill: the phone as sent ("" when none) */
  phoneRaw: string;
  academic: {
    batch: string; // "2025 to 2029"
    campus: string;
    mentor: string | null;
  };
  /** "B+", or null when not on record */
  bloodGroup: string | null;
  /** parents / guardians (prototype "Parent / Guardian details") */
  guardians: Guardian[];
  emergency: EmergencyContact | null;
  /** "18 Nov 2026", or null when not sent */
  updatedLabel: string | null;
};

export type Guardian = {
  name: string;
  initials: string;
  /** "Father", "Mother", "Guardian" */
  relation: string;
  email: string;
  phone: string;
};

export type EmergencyContact = {
  name: string;
  relationship: string;
  phone: string;
};

/** Edit Profile → profile.php?type=updateProfile (multipart) */
export type ProfileUpdate = {
  firstName: string;
  lastName: string;
  phone: string;
  /** new profile photo picked from the camera / library */
  avatar?: { uri: string; name: string; type: string };
};

/** checkIstUser: decides the IST app vs the normal app. */
export type IstUserStatus = {
  isIst: boolean;
  /** show the LearnPath menu only when true */
  hasLearningPath: boolean;
};
