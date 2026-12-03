
import api from "./api";
import type { AuthResponse } from "../types/api";

interface LoginRequest {
  email: string;
  password: string;
}

export async function loginUser(
  credentials: LoginRequest
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>(
    "/auth/login",
    credentials
  );

  const authData = response.data;

  localStorage.setItem("aurora_token", authData.accessToken);
  localStorage.setItem(
    "aurora_user",
    JSON.stringify(authData.user)
  );

  return authData;
}

export function logoutUser(): void {
  localStorage.removeItem("aurora_token");
  localStorage.removeItem("aurora_user");
}
