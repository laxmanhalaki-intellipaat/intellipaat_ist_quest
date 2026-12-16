import { faker } from '@faker-js/faker';
import type { User } from '@features/auth';
import { initials } from '@utils/string';

export function buildUser(overrides: Partial<User> = {}): User {
  const name = faker.person.fullName();
  return {
    id: faker.string.uuid(),
    name,
    email: faker.internet.email(),
    initials: initials(name),
    ...overrides,
  };
}
