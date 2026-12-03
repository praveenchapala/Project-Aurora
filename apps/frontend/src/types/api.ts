
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export type UserRole = "STUDENT" | "INSTRUCTOR" | "ADMIN";

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl: string | null;
  bio: string | null;
  active: boolean;
  emailVerified: boolean;
  roles: UserRole[];
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  user: User;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  instructorId: number;
  instructorName: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Enrollment {
  id: number;
  courseId: number;
  courseTitle: string;
  instructorName: string;
  enrolledAt: string;
  status: string;
}
