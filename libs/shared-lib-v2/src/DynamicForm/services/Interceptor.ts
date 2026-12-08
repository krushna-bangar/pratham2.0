import axios from 'axios';
import { refresh } from '../services/LoginService';

const instance = axios.create();

const refreshToken = async () => {
  const refresh_token = localStorage.getItem('refreshToken');
  if (refresh_token !== '' && refresh_token !== null) {
    try {
      const response = await refresh({ refresh_token });
      if (response) {
        const accessToken = response?.result?.access_token;
        const newRefreshToken = response?.result?.refresh_token;
        localStorage.setItem('token', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);
        return accessToken;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      throw error;
    }
  }
};

instance.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      const token = localStorage.getItem('token');
      if (token && config.url && !config.url.endsWith('user/v1/auth/login')) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      const academicYearId = localStorage.getItem('academicYearId');
      if (academicYearId) {
        config.headers.academicyearid = academicYearId;
      }
      // Read tenantId dynamically from localStorage on each request
      const currentTenantId = localStorage.getItem('tenantId');
      if (currentTenantId) {
        config.headers.tenantid = currentTenantId;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

instance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Learner self-registration has no session to refresh: its 401 means the
    // OTP verification (x-signup-token) is missing, expired or invalid. Let the
    // registration screen handle it instead of refreshing or logging out. Staff
    // creating users send their own access token and keep the normal handling.
    const headerOf = (name: string) =>
      originalRequest?.headers?.get?.(name) ?? originalRequest?.headers?.[name];
    const isLearnerSignupCreate =
      !!originalRequest?.url?.includes('/account/create') &&
      (!!headerOf('x-signup-token') || !headerOf('Authorization'));

    if (
      error?.response?.data?.responseCode === 401 &&
      !originalRequest._retry &&
      !isLearnerSignupCreate
    ) {
      if (error?.response?.request?.responseURL.includes('/auth/refresh')) {
        window.location.href = '/logout';
      } else {
        originalRequest._retry = true;
        try {
          const accessToken = await refreshToken();
          if (!accessToken) {
            window.location.href = '/logout';
          } else {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return instance(originalRequest);
          }
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }
    }
    return Promise.reject(error);
  }
);

export default instance;
