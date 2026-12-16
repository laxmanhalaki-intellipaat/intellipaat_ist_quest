// Public API of the mentor feature.
export { MentorScreen } from './screens/MentorScreen';
export { MentorThreadScreen } from './screens/MentorThreadScreen';
export {
  fetchMentor,
  mentorReducer,
  selectUnreadMentorCount,
} from './store/mentor.slice';
export type { MentorState } from './store/mentor.slice';
