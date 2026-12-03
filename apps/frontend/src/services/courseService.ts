import api from "./api";
import type { Course, ApiResponse, PageResponse } from "../types/api";

export async function getCourses(): Promise<Course[]> {
  const response = await api.get<ApiResponse<PageResponse<Course>>>(
    "/api/courses"
  );

  return response.data.data.content;
}

export async function getMyCourses(): Promise<Course[]> {
  const response = await api.get<ApiResponse<PageResponse<Course>>>(
    "/api/courses/mine"
  );

  return response.data.data.content;
}

export async function createCourse(data: {
  title: string;
  description: string;
}): Promise<Course> {
  const response = await api.post<ApiResponse<Course>>(
    "/api/courses",
    data
  );

  return response.data.data;
}

export async function updateCourse(
  id: number,
  data: {
    title: string;
    description: string;
  }
): Promise<Course> {
  const response = await api.put<ApiResponse<Course>>(
    `/api/courses/${id}`,
    data
  );

  return response.data.data;
}

export async function publishCourse(id: number): Promise<Course> {
  const response = await api.patch<ApiResponse<Course>>(
    `/api/courses/${id}/publish`
  );

  return response.data.data;
}