import dayjs from 'dayjs';
import type {
  AccountDto,
  CheckIstUserDto,
  IstStudentDto,
  ProfileDto,
  ProfileExtrasDto,
} from '../api/profile.dto';

/** Mock-only (no IST API yet). */
export const buildAccountDto = (): AccountDto => ({
  fee_due: { amount: 42500, currency: 'INR', due_date: '2026-11-15' },
  dues_count: 1,
  // relative so "3 months ago" holds whenever the mock runs
  password_changed_at: dayjs()
    .subtract(3, 'month')
    .subtract(2, 'day')
    .toISOString(),
  open_tickets: 1,
});

/** The demo IST student (same person as the Home / Campus fixtures). */
export const istStudentDto: IstStudentDto = {
  user_id: 4630764,
  name: 'Aarav Mehta',
  email: 'aarav.mehta@ist.edu.in',
  avatar_url: null,
  roll_number: 'IST24CS017',
  batch: '2024-28',
  section: 'A',
  college: { id: 4, name: 'IST Chennai', university: 'IIT Madras' },
  current_semester: { id: 3, name: 'Semester 3' },
  classes: [
    {
      id: 7,
      name: 'B.Tech CSE',
      college_id: 4,
      semester: { id: 3, name: 'Semester 3' },
    },
  ],
  has_learning_path: true,
};

export const checkIstUserDto: CheckIstUserDto = {
  is_ist: true,
  user_type: 'ist',
  student: istStudentDto,
};

/** Prototype `profile` view sample student. */
export const profileDto: ProfileDto & ProfileExtrasDto = {
  ...istStudentDto,
  date_of_birth: '2006-03-14',
  updated_at: '2026-11-18',
  gender: 'male',
  phone: '9876543210',
  address: '12, Lake View Road, Velachery, Chennai',
  mentor_name: 'Neha Krishnan',
  blood_group: 'B+',
  guardians: [
    {
      name: 'Rajesh Mehta',
      relation: 'FATHER',
      email: 'rajesh.mehta@gmail.com',
      phone: '9840012345',
    },
    {
      name: 'Sunita Mehta',
      relation: 'MOTHER',
      email: 'sunita.mehta@gmail.com',
      phone: '9840067890',
    },
  ],
  emergency_contact: {
    name: 'Rajesh Mehta',
    relationship: 'Father',
    phone: '9840012345',
  },
  learnpath_standing: {
    rank: 3,
    totalStudents: 58,
    score: 1240,
    levelNumber: 4,
    levelTitle: 'Explorer',
  },
};
