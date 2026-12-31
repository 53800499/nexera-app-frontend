import { env } from "@/shared/config/env";
import { fetchWithOfflineGuard } from "@/shared/http/fetchWithOfflineGuard";
import { tokenStorage } from "@/modules/auth/services/tokenStorage.service";

const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;

let refreshPromise: Promise<boolean> | null = null;

type RefreshResponse = {
  access_token: string;
  refresh_token: string;
};

async function runRefresh(): Promise<boolean> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return false;

  try {
    const response = await fetchWithOfflineGuard(`${env.apiBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${refreshToken}`,
      },
    });

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as {
        code?: string;
        message?: string;
      };
      tokenStorage.clearTokens();
      if (
        typeof window !== "undefined" &&
        (errBody?.code === "SESSION_REPLACED_OTHER_DEVICE" ||
          (typeof errBody?.message === "string" &&
            errBody.message.includes("autre appareil"))) &&
        !window.location.pathname.startsWith("/signin") &&
        !window.location.pathname.startsWith("/platform/login")
      ) {
        window.location.replace("/signin?reason=session_replaced");
      }
      return false;
    }

    const body = (await response.json()) as RefreshResponse;
    if (!body.access_token || !body.refresh_token) {
      tokenStorage.clearTokens();
      return false;
    }

    // Si une session "Mode Tenue Cabinet" est active, renouveler le jeton scopé du dossier client
    // afin de ne jamais basculer silencieusement sur le tenant du cabinet.
    if (typeof window !== "undefined") {
      const rawReturn = sessionStorage.getItem("nexera_cabinet_return_session");
      if (rawReturn) {
        try {
          const saved = JSON.parse(rawReturn);
          const updatedReturn = {
            ...saved,
            accessToken: body.access_token,
            refreshToken: body.refresh_token,
            expiresAt: Date.now() + ACCESS_TOKEN_TTL_MS,
          };
          sessionStorage.setItem(
            "nexera_cabinet_return_session",
            JSON.stringify(updatedReturn),
          );

          const reEnterEndpoint = saved.isOwnCabinet
            ? `${env.apiBaseUrl}/cabinet/suite/enter-own-workspace`
            : `${env.apiBaseUrl}/cabinet/companies/${saved.companyId}/enter-workspace`;

          const reEnter = await fetchWithOfflineGuard(reEnterEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${body.access_token}`,
            },
          });

          if (reEnter.ok) {
            const scoped = await reEnter.json();
            tokenStorage.setTokens(
              {
                accessToken: scoped.accessToken,
                refreshToken: body.refresh_token,
                expiresAt: scoped.expiresAt || Date.now() + 2 * 60 * 60 * 1000,
              },
              false,
            );
            const currentStored = tokenStorage.getStoredUser();
            if (currentStored && Array.isArray(scoped.permissions)) {
              tokenStorage.setStoredUser({
                ...currentStored,
                roles: Array.isArray(scoped.roles) ? scoped.roles : currentStored.roles,
                permissions: scoped.permissions,
              });
            }
            return true;
          }

          // Accès révoqué par le client : retour propre à l'espace cabinet
          tokenStorage.setTokens(
            {
              accessToken: body.access_token,
              refreshToken: body.refresh_token,
              expiresAt: Date.now() + ACCESS_TOKEN_TTL_MS,
            },
            false,
          );
          if (saved.user) {
            tokenStorage.setStoredUser(saved.user);
          }
          sessionStorage.removeItem("nexera_cabinet_return_session");
          window.location.href = "/cabinet";
          return false;
        } catch {
          return false;
        }
      }
    }

    tokenStorage.setTokens(
      {
        accessToken: body.access_token,
        refreshToken: body.refresh_token,
        expiresAt: Date.now() + ACCESS_TOKEN_TTL_MS,
      },
      false,
    );

    return true;
  } catch {
    return false;
  }
}

export async function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = runRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}
