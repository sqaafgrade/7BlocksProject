import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;

describe('Firestore security rules', () => {
  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-farmly',
      firestore: {
        rules: readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  afterAll(async () => {
    await env.cleanup();
  });

  it('requires Google sign-in provider for user profile creation', async () => {
    const passwordUser = env.authenticatedContext('user-1', {
      email: 'a@example.com',
      firebase: { sign_in_provider: 'password' },
    });
    await assertFails(
      setDoc(doc(passwordUser.firestore(), 'users/user-1'), {
        uid: 'user-1',
        name: 'Aarav',
        email: 'a@example.com',
        photo: '',
        role: 'farmer',
        phone: '',
        address: '',
      }),
    );

    const googleUser = env.authenticatedContext('user-1', {
      email: 'a@example.com',
      firebase: { sign_in_provider: 'google.com' },
    });
    await assertSucceeds(
      setDoc(doc(googleUser.firestore(), 'users/user-1'), {
        uid: 'user-1',
        name: 'Aarav',
        email: 'a@example.com',
        photo: '',
        role: 'farmer',
        phone: '',
        address: '',
      }),
    );
  });
});
