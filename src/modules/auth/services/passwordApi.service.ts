import { apiClient } from "@/shared/http/apiClient";

export type ForgotPasswordResponse = {
  message: string;
  recipientEmail?: string;
};

type MessageResponse = {
  message: string;
};

export class PasswordApiService {
  async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    return apiClient<ForgotPasswordResponse>("/forgot-password", {
      method: "POST",
      body: { email },
    });
  }

  async resetPassword(
    token: string,
    password: string,
  ): Promise<MessageResponse> {
    return apiClient<MessageResponse>("/reset-password", {
      method: "POST",
      body: { token, password },
    });
  }
}

export const passwordApi = new PasswordApiService();
