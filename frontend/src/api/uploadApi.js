import api, { USE_MOCK } from "./client";
import { mockExtra } from "./mock/mockExtras";
export async function uploadImage(path, file) {
  if (USE_MOCK) return mockExtra("image", { path, file });
  const body = new FormData();
  body.append("file", file);
  return (await api.post(path, body)).data;
}
export const removeImage = async (path) =>
  USE_MOCK ? mockExtra("image", { path }) : (await api.delete(path)).data;
export async function importQuestions(id, file) {
  if (USE_MOCK) return mockExtra("csv", { id, file });
  const body = new FormData();
  body.append("file", file);
  return (await api.post(`/teacher/quizzes/${id}/import-questions/`, body))
    .data;
}
