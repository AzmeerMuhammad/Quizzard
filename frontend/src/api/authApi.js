import { mockExtra } from "./mock/mockExtras";
import apiClient, { USE_MOCK } from "./client";
import {
  mockGetMe,
  mockLogin,
  mockLogout,
  mockRegister,
} from "./mock/mockAuth";

export async function registerUser(payload) {
  if (USE_MOCK) return mockRegister(payload);
  const { data } = await apiClient.post("/auth/register/", payload);
  return data;
}

export async function loginUser(payload) {
  if (USE_MOCK) return mockLogin(payload);
  const { data } = await apiClient.post("/auth/login/", payload);
  return data;
}

export async function logoutUser() {
  if (USE_MOCK) return mockLogout();
  const { data } = await apiClient.post("/auth/logout/");
  return data;
}

export async function fetchCurrentUser() {
  if (USE_MOCK) return mockGetMe();
  const { data } = await apiClient.get("/auth/me/");
  return data;
}

export async function verifyEmail(token) {
  if (USE_MOCK) return mockExtra("verify", { token });
  return (await apiClient.post("/auth/verify-email/", { token })).data;
}
export async function resendVerification(email) {
  if (USE_MOCK) return mockExtra("resend", { email });
  return (await apiClient.post("/auth/resend-verification/", { email })).data;
}
export async function updateProfile(name) {
  if (USE_MOCK) return mockExtra("profile", { name });
  return (await apiClient.patch("/auth/me/", { name })).data;
}
