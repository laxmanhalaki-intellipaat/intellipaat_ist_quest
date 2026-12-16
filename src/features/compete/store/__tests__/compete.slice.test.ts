import {
  appealSent,
  competeReducer,
  initialCompeteState,
  referralRequested,
  registered,
  waitlistToggled,
} from '../compete.slice';

it('tracks registrations, waitlist, referrals and appeals', () => {
  let s = competeReducer(initialCompeteState, registered('c2'));
  s = competeReducer(s, waitlistToggled('c6'));
  s = competeReducer(s, referralRequested({ hackathonId: 'c3', key: 'lp' }));
  s = competeReducer(
    s,
    appealSent({ contestId: 'nov-sprint', about: 'Exam Clash' }),
  );
  expect(s.registered.c2).toBe(true);
  expect(s.waitlisted.c6).toBe(true);
  expect(s.referrals['c3:lp']).toBe(true);
  expect(s.appeals).toEqual(['nov-sprint:Exam Clash']);
  s = competeReducer(s, waitlistToggled('c6'));
  expect(s.waitlisted.c6).toBeUndefined();
});
