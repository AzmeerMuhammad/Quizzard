import apiClient, { USE_MOCK } from './client';
import {
  mockGetMe,
  mockLogin,
  mockLogout,
  mockRegister,
} from './mock/mockAuth';

export async function registerUser(payload) {
  if (USE_MOCK) return mockRegister(payload);
  const { data } = await apiClient.post('/auth/register/', payload);
  return data;
}

export async function loginUser(payload) {
  if (USE_MOCK) return mockLogin(payload);
  const { data } = await apiClient.post('/auth/login/', payload);
  return data;
}

export async function logoutUser() {
  if (USE_MOCK) return mockLogout();
  const { data } = await apiClient.post('/auth/logout/');
  return data;
}

export async function fetchCurrentUser() {
  if (USE_MOCK) return mockGetMe();
  const { data } = await apiClient.get('/auth/me/');
  return data;
}

