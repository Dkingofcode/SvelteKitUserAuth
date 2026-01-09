// src/lib/stores/auth.ts
import { writable, derived } from 'svelte/store';
import api from '$lib/services/api';
import type { User } from '$lib/types/user';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
  requires2FA: boolean;
  tempEmail: string | null;
  tempPassword: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null,
  refreshToken: typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null,
  loading: false,
  error: null,
  requires2FA: false,
  tempEmail: null,
  tempPassword: null,
};

function createAuthStore() {
  const { subscribe, set, update } = writable<AuthState>(initialState);

  return {
    subscribe,

    // Derived store for isAuthenticated
    isAuthenticated: derived({ subscribe }, ($state) => !!$state.user),

    // Actions
    async login(email: string, password: string) {
      update(state => ({ ...state, loading: true, error: null }));

      try {
        const response = await api.post('/auth/login', { email, password });
        const data = response.data.data;

        if (data.requiresTwoFactor) {
          update(state => ({
            ...state,
            loading: false,
            requires2FA: true,
            tempEmail: email,
            tempPassword: password,
          }));
        } else {
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken);

          update(state => ({
            ...state,
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            loading: false,
            requires2FA: false,
            tempEmail: null,
            tempPassword: null,
          }));
        }
      } catch (err: any) {
        update(state => ({
          ...state,
          loading: false,
          error: err.response?.data?.message || 'Login failed',
        }));
        throw err;
      }
    },

    async register(userData: {
      email: string;
      username: string;
      password: string;
      firstName?: string;
      lastName?: string;
    }) {
      update(state => ({ ...state, loading: true, error: null }));

      try {
        const response = await api.post('/auth/register', userData);
        const data = response.data.data;

        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);

        update(state => ({
          ...state,
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          loading: false,
        }));
      } catch (err: any) {
        update(state => ({
          ...state,
          loading: false,
          error: err.response?.data?.message || 'Registration failed',
        }));
        throw err;
      }
    },

    async verify2FA(email: string, password: string, token: string) {
      update(state => ({ ...state, loading: true, error: null }));

      try {
        const response = await api.post('/auth/verify-2fa', {
          email,
          password,
          token,
        });
        const data = response.data.data;

        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);

        update(state => ({
          ...state,
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          loading: false,
          requires2FA: false,
          tempEmail: null,
          tempPassword: null,
        }));
      } catch (err: any) {
        update(state => ({
          ...state,
          loading: false,
          error: err.response?.data?.message || '2FA verification failed',
        }));
        throw err;
      }
    },

    async logout() {
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          await api.post('/auth/logout', { refreshToken });
        }
      } catch (err) {
        console.error('Logout error:', err);
      } finally {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');

        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          loading: false,
          error: null,
          requires2FA: false,
          tempEmail: null,
          tempPassword: null,
        });
      }
    },

    async getCurrentUser() {
      try {
        const response = await api.get('/auth/me');
        update(state => ({
          ...state,
          user: response.data.data.user,
        }));
      } catch (err) {
        console.error('Get current user error:', err);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        
        set({
          ...initialState,
          accessToken: null,
          refreshToken: null,
        });
      }
    },

    clearError() {
      update(state => ({ ...state, error: null }));
    },
  };
}

export const authStore = createAuthStore();