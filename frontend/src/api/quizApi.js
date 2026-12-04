import apiClient, { USE_MOCK } from './client';
import {
  mockCreateTeacherQuiz,
  mockDeleteTeacherQuiz,
  mockGetStudentQuizDetail,
  mockGetStudentQuizzes,
  mockGetTeacherQuiz,
  mockGetTeacherQuizzes,
  mockTogglePublishQuiz,
  mockUpdateTeacherQuiz,
} from './mock/mockQuiz';

// Teacher endpoints
export async function getTeacherQuizzes() {
  if (USE_MOCK) return mockGetTeacherQuizzes();
  const { data } = await apiClient.get('/teacher/quizzes/');
  return data;
}

export async function getTeacherQuiz(quizId) {
  if (USE_MOCK) return mockGetTeacherQuiz(quizId);
  const { data } = await apiClient.get(`/teacher/quizzes/${quizId}/`);
  return data;
}

export async function createTeacherQuiz(payload) {
  if (USE_MOCK) return mockCreateTeacherQuiz(payload);
  const { data } = await apiClient.post('/teacher/quizzes/', payload);
  return data;
}

export async function updateTeacherQuiz(quizId, payload) {
  if (USE_MOCK) return mockUpdateTeacherQuiz(quizId, payload);
  const { data } = await apiClient.put(`/teacher/quizzes/${quizId}/`, payload);
  return data;
}

export async function deleteTeacherQuiz(quizId) {
  if (USE_MOCK) return mockDeleteTeacherQuiz(quizId);
  const { data } = await apiClient.delete(`/teacher/quizzes/${quizId}/`);
  return data;
}

export async function togglePublishQuiz(quizId) {
  if (USE_MOCK) return mockTogglePublishQuiz(quizId);
  const { data } = await apiClient.post(`/teacher/quizzes/${quizId}/publish/`);
  return data;
}

// Student endpoints
export async function getStudentQuizzes(params = {}) {
  if (USE_MOCK) return mockGetStudentQuizzes(params);
  const { data } = await apiClient.get('/quizzes/', { params });
  return data;
}

export async function getStudentQuizDetail(quizId) {
  if (USE_MOCK) return mockGetStudentQuizDetail(quizId);
  const { data } = await apiClient.get(`/quizzes/${quizId}/`);
  return data;
}

