const { createAuthCodeStore } = require('./authCodes');

const entry = {
  clientId: 'c1',
  redirectUri: 'http://localhost:1/cb',
  codeChallenge: 'abc',
  token: 't',
};

function setup() {
  const clock = { t: 1000 };
  const store = createAuthCodeStore({ now: () => clock.t });
  return { clock, store };
}

describe('createAuthCodeStore', () => {
  it('returns the entry once on consume', () => {
    const { store } = setup();
    const code = store.issue(entry);
    expect(store.consume(code)).toEqual(entry);
    expect(store.consume(code)).toBeNull();
  });

  it('peek does not remove the entry', () => {
    const { store } = setup();
    const code = store.issue(entry);
    expect(store.peek(code)).toEqual(entry);
    expect(store.peek(code)).toEqual(entry);
    expect(store.consume(code)).toEqual(entry);
  });

  it('expires codes after ttlMs', () => {
    const { clock, store } = setup();
    const code = store.issue(entry);
    clock.t += 300001;
    expect(store.peek(code)).toBeNull();
    expect(store.consume(code)).toBeNull();
  });

  it('returns null for an unknown code', () => {
    const { store } = setup();
    expect(store.peek('nope')).toBeNull();
    expect(store.consume('nope')).toBeNull();
  });
});
