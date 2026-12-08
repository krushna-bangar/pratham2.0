// Hand-off of the OTP-verified mobile from EnrolModal to the registration page.
//
// After verify-otp (reason "signup") the backend returns a signupToken: proof
// that this mobile passed OTP. Account create requires it (x-signup-token
// header), bound to the same mobile. We keep both in sessionStorage, which
// belongs to this browser tab only: a copied or shared registration link opened
// in another tab, browser or device carries no verification, so the
// registration page sends that visitor home. It survives a refresh in the same
// tab, so a real learner keeps their place.
//
// The check here is for the screens only. The backend verifies the token
// itself on create; nothing stored in the browser is trusted on its own.

const STORAGE_KEY = 'signupVerification';
// Used when the backend sends no token (before the backend change is live) or
// the token carries no expiry. Matches the backend's default token lifetime.
const FALLBACK_TTL_MS = 30 * 60 * 1000;

export interface VerifiedMobile {
  mobile: string;
  signupToken?: string;
}

interface StoredVerification extends VerifiedMobile {
  expiresAt: number;
}

// Reads the token's payload without checking its signature (only the backend
// can do that). Used to keep the screens in line with the token's own expiry
// and mobile.
const readTokenPayload = (
  token: string
): { exp?: number; mobile?: string } | null => {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

// The backend binds the token to "+91<mobile>"; the app works with 10 digits.
const sameMobile = (tokenMobile: string | undefined, mobile: string) =>
  !!tokenMobile && tokenMobile.replace(/^\+91/, '') === mobile;

export const setVerifiedMobile = async (data: VerifiedMobile): Promise<void> => {
  if (typeof window === 'undefined') return;
  const payload = data.signupToken ? readTokenPayload(data.signupToken) : null;
  const expiresAt = payload?.exp
    ? payload.exp * 1000
    : Date.now() + FALLBACK_TTL_MS;
  const stored: StoredVerification = {
    mobile: data.mobile,
    ...(data.signupToken ? { signupToken: data.signupToken } : {}),
    expiresAt,
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
};

// Returns the verification for this tab, or null when there is none, it has
// expired, or its token belongs to a different mobile.
export const getVerifiedMobile = async (): Promise<VerifiedMobile | null> => {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const stored: StoredVerification = JSON.parse(raw);
    const valid =
      !!stored?.mobile &&
      typeof stored.expiresAt === 'number' &&
      Date.now() < stored.expiresAt &&
      (!stored.signupToken ||
        sameMobile(readTokenPayload(stored.signupToken)?.mobile, stored.mobile));
    if (!valid) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return {
      mobile: stored.mobile,
      ...(stored.signupToken ? { signupToken: stored.signupToken } : {}),
    };
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export const clearVerifiedMobile = (): void => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(STORAGE_KEY);
};
