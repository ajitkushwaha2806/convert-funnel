import { apiDelete, apiGet, apiPost } from "@/lib/api-client";

export const SESSIONS_ENDPOINTS = {
  LIST: "/api/auth/sessions",
  byId: (familyId: string) =>
    `/api/auth/sessions/${encodeURIComponent(familyId)}`,
  LOGOUT_ALL: "/api/auth/sessions/logout-all",
} as const;

export interface ActiveSessionItem {
  id: string;
  deviceName: string;
  ipAddress: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface SessionsListResponse {
  sessions: ActiveSessionItem[];
  count: number;
}

export interface RevokeSessionResponse {
  success: boolean;
  loggedOutCurrent: boolean;
}

export interface LogoutAllResponse {
  success: boolean;
  revokedCount: number;
  loggedOutCurrent: boolean;
}

export const SessionsService = {
  async listActiveSessions(): Promise<SessionsListResponse> {
    const data = await apiGet<Partial<SessionsListResponse>>(
      SESSIONS_ENDPOINTS.LIST
    );
    const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
    return {
      sessions,
      count: typeof data?.count === "number" ? data.count : sessions.length,
    };
  },

  async revokeSession(familyId: string): Promise<RevokeSessionResponse> {
    return apiDelete<RevokeSessionResponse>(SESSIONS_ENDPOINTS.byId(familyId));
  },

  async logoutAllDevices(
    includeCurrent = false
  ): Promise<LogoutAllResponse> {
    return apiPost<LogoutAllResponse>(SESSIONS_ENDPOINTS.LOGOUT_ALL, {
      includeCurrent,
    });
  },
};
