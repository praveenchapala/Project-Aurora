
import api from "./api";
import type { ApiResponse, Enrollment } from "../types/api";

export async function checkEnrollment(
  courseId: number
): Promise<boolean> {
  const response = await api.get<ApiResponse<boolean>>(
    `/api/courses/${courseId}/enrollment`
  );

  return response.data.data;
}

export async function enrollInCourse(
  courseId: number
): Promise<Enrollment> {
  const response = await api.post<ApiResponse<Enrollment>>(
    `/api/courses/${courseId}/enroll`
  );

  return response.data.data;
}

export async function getMyEnrollments(): Promise<Enrollment[]> {
  const response = await api.get<ApiResponse<Enrollment[]>>(
    "/api/enrollments/me"
  );

  return response.data.data;
}
