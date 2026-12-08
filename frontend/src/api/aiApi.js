import api, { USE_MOCK } from "./client";
import { mockExtra } from "./mock/mockExtras";
export const getFeatures = async () =>
  USE_MOCK ? { ai_generation: true } : (await api.get("/features/")).data;
export const generateQuestions = async (payload) =>
  USE_MOCK
    ? mockExtra("generate", payload)
    : (await api.post("/teacher/ai/generate-questions/", payload)).data;
export const getRecommendations = async () =>
  USE_MOCK
    ? mockExtra("recommendations")
    : (await api.get("/my/recommendations/")).data;
