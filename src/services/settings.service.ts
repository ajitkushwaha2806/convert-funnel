import { apiGet, apiPatch } from "@/lib/api-client";
import { SETTINGS_ENDPOINTS } from "@/components/pages/settings/settings.constants";

export interface UserSettingsResponse {
  autoAcceptCall: boolean;
  preferredSimSlot: number;
  dialerToken: string;
}

export interface UpdateUserSettingsInput {
  autoAcceptCall?: boolean;
  preferredSimSlot?: number;
}

export const SettingsService = {
  async getSettings(): Promise<UserSettingsResponse> {
    const data = await apiGet<Partial<UserSettingsResponse>>(
      SETTINGS_ENDPOINTS.USER_SETTINGS
    );
    return {
      autoAcceptCall: Boolean(data?.autoAcceptCall),
      preferredSimSlot:
        typeof data?.preferredSimSlot === "number" ? data.preferredSimSlot : -1,
      dialerToken:
        typeof data?.dialerToken === "string" ? data.dialerToken : "",
    };
  },

  async updateSettings(
    payload: UpdateUserSettingsInput
  ): Promise<Partial<UserSettingsResponse>> {
    return apiPatch<Partial<UserSettingsResponse>, UpdateUserSettingsInput>(
      SETTINGS_ENDPOINTS.USER_SETTINGS,
      payload
    );
  },
};
