import apiClient, { USE_MOCK } from './client';
import { mockGetQuizAnalytics } from './mock/mockAnalytics';

export async function getQuizAnalytics(quizId) {
  if (USE_MOCK) return mockGetQuizAnalytics(quizId);
  const { data } = await apiClient.get(`/teacher/quizzes/${quizId}/analytics/`);
  return data;
}

