import apiClient, { USE_MOCK } from "./client";
import {
  mockGetAttempt,
  mockGetAttemptResult,
  mockGetMyAttempts,
  mockGetMyStats,
  mockSaveAnswer,
  mockStartAttempt,
  mockSubmitAttempt,
} from "./mock/mockAttempt";

export async function startAttempt(quizId) {
  if (USE_MOCK) return mockStartAttempt(quizId);
  const { data } = await apiClient.post(`/quizzes/${quizId}/start/`);
  return data;
}

export async function getAttempt(attemptId) {
  if (USE_MOCK) return mockGetAttempt(attemptId);
  const { data } = await apiClient.get(`/attempts/${attemptId}/`);
  return data;
}

export async function saveAttemptAnswer(attemptId, payload) {
  if (USE_MOCK) return mockSaveAnswer(attemptId, payload);
  const { data } = await apiClient.put(
    `/attempts/${attemptId}/answers/`,
    payload,
  );
  return data;
}

export async function submitAttempt(attemptId) {
  if (USE_MOCK) return mockSubmitAttempt(attemptId);
  const { data } = await apiClient.post(`/attempts/${attemptId}/submit/`);
  return data;
}

export async function getAttemptResult(attemptId) {
  if (USE_MOCK) return mockGetAttemptResult(attemptId);
  const { data } = await apiClient.get(`/attempts/${attemptId}/result/`);
  return data;
}

export async function getMyAttempts() {
  if (USE_MOCK) return mockGetMyAttempts();
  const { data } = await apiClient.get("/my/attempts/");
  return data;
}

export async function getMyStats() {
  if (USE_MOCK) return mockGetMyStats();
  const { data } = await apiClient.get("/my/stats/");
  return data;
}
