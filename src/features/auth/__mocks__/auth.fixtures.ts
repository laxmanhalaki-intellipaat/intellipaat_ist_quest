import { resetQuestMock } from '@services/api/quest/questMock';

/** Demo account and SSO tokens of the shared IST API mock (dev builds + Jest). */
export {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_SSO_TOKEN,
  DEMO_USERNAME,
  INELIGIBLE_SSO_TOKEN,
  SUSPENDED_SSO_TOKEN,
} from '@services/api/quest/questMock';

/** Jest: call in beforeEach to forget used SSO tokens. */
export function resetAuthFixtures() {
  resetQuestMock();
}
