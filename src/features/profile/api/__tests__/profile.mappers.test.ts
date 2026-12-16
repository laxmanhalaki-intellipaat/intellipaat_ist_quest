import dayjs from 'dayjs';
import { formatCurrency } from '@utils/number';
import {
  buildAccountDto,
  checkIstUserDto,
  profileDto,
} from '../../__mocks__/profile.fixtures';
import {
  formatBatch,
  formatPhone,
  timeAgo,
  toAccount,
  toProfileFromMe,
  toIstUserStatus,
  toProfile,
} from '../profile.mappers';

const NOW = dayjs('2026-11-12T10:00:00');
const student = toProfile(profileDto);

describe('profile mappers', () => {
  it('maps the account summary (identity from getProfile)', () => {
    const a = toAccount(
      { ...buildAccountDto(), password_changed_at: '2026-08-10T09:00:00' },
      student,
      NOW,
    );
    expect(a.student).toEqual({
      fullName: 'Aarav Mehta',
      initials: 'AM',
      program: 'B.Tech CSE',
      campus: 'IST Chennai',
      rollNo: 'IST24CS017',
      detail: 'B.Tech CSE · Section A · Sem 3',
    });
    expect(a.feeDue).toEqual({ amountLabel: '₹42,500', dueLabel: '15 Nov' });
    expect(a.passwordLabel).toBe('Last changed 3 months ago');
    expect(a.duesCount).toBe(1);
  });

  it('handles no fee due and no password date', () => {
    const a = toAccount(
      { ...buildAccountDto(), fee_due: null, password_changed_at: null },
      student,
      NOW,
    );
    expect(a.feeDue).toBeNull();
    expect(a.passwordLabel).toBe('Keep your account secure');
  });

  it.each([
    ['2026-11-12T08:00:00', 'today'],
    ['2026-11-11T08:00:00', 'yesterday'],
    ['2026-11-02T08:00:00', '10 days ago'],
    ['2026-10-01T08:00:00', '1 month ago'],
    ['2024-10-01T08:00:00', '2 years ago'],
  ])('timeAgo(%s) → %s', (iso, label) => {
    expect(timeAgo(iso, NOW)).toBe(label);
  });

  it('formats rupees with Indian grouping', () => {
    expect(formatCurrency(42500)).toBe('₹42,500');
    expect(formatCurrency(142500)).toBe('₹1,42,500');
  });

  it('maps getProfile with guardians and emergency contact', () => {
    expect(student).toEqual({
      fullName: 'Aarav Mehta',
      firstName: 'Aarav',
      lastName: 'Mehta',
      initials: 'AM',
      avatarUrl: null,
      program: 'B.Tech CSE',
      section: 'A',
      semesterLabel: 'Semester 3',
      rollNo: 'IST24CS017',
      personal: {
        dateOfBirth: '14 March 2006',
        gender: 'Male',
        email: 'aarav.mehta@ist.edu.in',
        phone: formatPhone('9876543210'),
        address: '12, Lake View Road, Velachery, Chennai',
      },
      academic: {
        batch: '2024 to 2028',
        campus: 'IST Chennai',
        mentor: 'Neha Krishnan',
      },
      phoneRaw: '9876543210',
      bloodGroup: 'B+',
      guardians: [
        {
          name: 'Rajesh Mehta',
          initials: 'RM',
          relation: 'Father',
          email: 'rajesh.mehta@gmail.com',
          phone: formatPhone('9840012345'),
        },
        {
          name: 'Sunita Mehta',
          initials: 'SM',
          relation: 'Mother',
          email: 'sunita.mehta@gmail.com',
          phone: formatPhone('9840067890'),
        },
      ],
      emergency: {
        name: 'Rajesh Mehta',
        relationship: 'Father',
        phone: formatPhone('9840012345'),
      },
      updatedLabel: '18 Nov 2026',
    });
  });

  it('has no guardians or emergency contact when not sent', () => {
    const p = toProfile({
      ...profileDto,
      guardians: null,
      emergency_contact: null,
      blood_group: null,
    });
    expect(p.guardians).toEqual([]);
    expect(p.emergency).toBeNull();
    expect(p.bloodGroup).toBeNull();
  });

  it('prefers first_name / last_name for Edit Profile when sent', () => {
    expect(
      toProfile({ ...profileDto, first_name: 'Aarav K.', last_name: 'S' }),
    ).toMatchObject({ firstName: 'Aarav K.', lastName: 'S' });
    expect(
      toProfile({ ...profileDto, name: 'Ravi Kumar Varma' }),
    ).toMatchObject({ firstName: 'Ravi', lastName: 'Kumar Varma' });
  });

  it('uses extra personal fields if the API starts sending them', () => {
    const p = toProfile({
      ...profileDto,
      date_of_birth: '2007-03-14',
      gender: 'male',
      phone: '+919876543210',
    } as typeof profileDto);
    expect(p.personal).toMatchObject({
      dateOfBirth: '14 March 2007',
      gender: 'Male',
      phone: '+91 98765 43210',
    });
    expect(p.phoneRaw).toBe('+919876543210');
  });

  it('falls back to the college and dashes when class / semester are missing', () => {
    const p = toProfile({
      ...profileDto,
      classes: [],
      current_semester: null,
      roll_number: null,
      section: '',
    });
    expect(p).toMatchObject({
      program: 'IST Chennai',
      semesterLabel: '—',
      rollNo: '—',
      section: '—',
    });
  });

  it.each([
    ['2022-26', '2022 to 2026'],
    ['2025-2029', '2025 to 2029'],
    ['Batch A', 'Batch A'],
    [null, '—'],
  ])('formatBatch(%s) → %s', (input, out) => {
    expect(formatBatch(input)).toBe(out);
  });

  it('maps checkIstUser', () => {
    expect(toIstUserStatus(checkIstUserDto)).toEqual({
      isIst: true,
      hasLearningPath: true,
    });
    expect(
      toIstUserStatus({ is_ist: false, user_type: 'normal', student: null }),
    ).toEqual({ isIst: false, hasLearningPath: false });
  });

  it('formats Indian mobiles, leaves others alone', () => {
    expect(formatPhone('+91 9876543210')).toBe('+91 98765 43210');
    expect(formatPhone('+1 415 555 0100')).toBe('+1 415 555 0100');
  });
});

describe('toProfileFromMe (GET /me)', () => {
  it('maps the user and the student record', () => {
    const { sample } = jest.requireActual('@services/api/quest/__samples__');
    const p = toProfileFromMe(sample('me'), 'Ethan External Mentor');
    expect(p.fullName).toBe('Test Student');
    expect(p.rollNo).toBe('P001');
    expect(p.program).toBe('CSE-A');
    expect(p.semesterLabel).toBe('Year 1');
    expect(p.academic).toEqual({
      batch: '2026 to 2030',
      campus: 'Test Campus Pune',
      mentor: 'Ethan External Mentor',
    });
    expect(p.personal.email).toBe('teststudent@example.test');
    expect(p.personal.phone).toBe('—');
    expect(p.guardians).toEqual([]);
  });
});
