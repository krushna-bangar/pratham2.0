/**
 * @jest-environment jsdom
 */
import {
  clearVerifiedMobile,
  getVerifiedMobile,
  setVerifiedMobile,
} from '../src/utils/verifiedMobile';

// Unsigned stand-in for the backend's signup token: the frontend only reads
// its payload (the backend checks the signature).
const fakeToken = (payload: object) => {
  const b64url = (o: object) =>
    btoa(JSON.stringify(o))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(payload)}.sig`;
};

const nowSec = () => Math.floor(Date.now() / 1000);
const mobile = '9876543210';

describe('verifiedMobile', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    sessionStorage.clear();
  });

  it('returns the mobile and token saved after OTP', async () => {
    const signupToken = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() + 1800 });
    await setVerifiedMobile({ mobile, signupToken });
    expect(await getVerifiedMobile()).toEqual({ mobile, signupToken });
  });

  it('returns null when nothing was verified in this tab (shared link, new tab)', async () => {
    expect(await getVerifiedMobile()).toBeNull();
  });

  it('returns null and forgets an expired token', async () => {
    const signupToken = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() - 1 });
    await setVerifiedMobile({ mobile, signupToken });
    expect(await getVerifiedMobile()).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });

  it('returns null when the token belongs to another mobile', async () => {
    const signupToken = fakeToken({ mobile: '+911111111111', exp: nowSec() + 1800 });
    await setVerifiedMobile({ mobile, signupToken });
    expect(await getVerifiedMobile()).toBeNull();
  });

  it('keeps the latest verification (e.g. after Resend OTP)', async () => {
    const first = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() + 1800, n: 1 });
    const second = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() + 1800, n: 2 });
    await setVerifiedMobile({ mobile, signupToken: first });
    await setVerifiedMobile({ mobile, signupToken: second });
    expect((await getVerifiedMobile())?.signupToken).toBe(second);
  });

  it('works without a token (backend change not live yet) for 30 minutes', async () => {
    const start = Date.now();
    await setVerifiedMobile({ mobile });
    expect(await getVerifiedMobile()).toEqual({ mobile });

    jest.spyOn(Date, 'now').mockReturnValue(start + 31 * 60 * 1000);
    expect(await getVerifiedMobile()).toBeNull();
  });

  it('treats corrupt storage as no verification', async () => {
    sessionStorage.setItem('signupVerification', '{not json');
    expect(await getVerifiedMobile()).toBeNull();
  });

  it('clears the verification after registration', async () => {
    await setVerifiedMobile({ mobile });
    clearVerifiedMobile();
    expect(await getVerifiedMobile()).toBeNull();
  });
});
