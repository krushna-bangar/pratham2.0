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

  it('returns the mobile and token saved after OTP', () => {
    const signupToken = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() + 1800 });
    setVerifiedMobile({ mobile, signupToken });
    expect(getVerifiedMobile()).toEqual({ mobile, signupToken });
  });

  it('returns null when nothing was verified in this tab (shared link, new tab)', () => {
    expect(getVerifiedMobile()).toBeNull();
  });

  it('returns null and forgets an expired token', () => {
    const signupToken = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() - 1 });
    setVerifiedMobile({ mobile, signupToken });
    expect(getVerifiedMobile()).toBeNull();
    expect(sessionStorage).toHaveLength(0);
  });

  it('returns null when the token belongs to another mobile', () => {
    const signupToken = fakeToken({ mobile: '+911111111111', exp: nowSec() + 1800 });
    setVerifiedMobile({ mobile, signupToken });
    expect(getVerifiedMobile()).toBeNull();
  });

  it('keeps the latest verification (e.g. after Resend OTP)', () => {
    const first = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() + 1800, n: 1 });
    const second = fakeToken({ mobile: `+91${mobile}`, exp: nowSec() + 1800, n: 2 });
    setVerifiedMobile({ mobile, signupToken: first });
    setVerifiedMobile({ mobile, signupToken: second });
    expect(getVerifiedMobile()?.signupToken).toBe(second);
  });

  it('works without a token (backend change not live yet) for 30 minutes', () => {
    const start = Date.now();
    setVerifiedMobile({ mobile });
    expect(getVerifiedMobile()).toEqual({ mobile });

    jest.spyOn(Date, 'now').mockReturnValue(start + 31 * 60 * 1000);
    expect(getVerifiedMobile()).toBeNull();
  });

  it('treats corrupt storage as no verification', () => {
    sessionStorage.setItem('signupVerification', '{not json');
    expect(getVerifiedMobile()).toBeNull();
  });

  it('clears the verification after registration', () => {
    setVerifiedMobile({ mobile });
    clearVerifiedMobile();
    expect(getVerifiedMobile()).toBeNull();
  });
});
