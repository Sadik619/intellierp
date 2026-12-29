
import { useEffect, useRef, useState } from "react";
import { App as AntdApp, Button, Spin } from "antd";
import { useMsal } from "@azure/msal-react";
import {
  InteractionRequiredAuthError,
  InteractionStatus,
} from "@azure/msal-browser";

import api from "../services/api";
import { apiTokenRequest } from "../auth/msalConfig";

function MicrosoftLogin({
  onLoginSuccess,
  onLogout,
  redirectAccount,
}) {
  const { instance, inProgress } = useMsal();
  const { message } = AntdApp.useApp();

  const [loading, setLoading] = useState(false);

  const completionStarted = useRef(false);
  const loginStarted = useRef(false);

  const interactionInProgress =
    inProgress !== InteractionStatus.None;

  // Only use an account returned by an explicit Microsoft redirect.
  // Do not automatically authenticate using a cached account.
  const account = redirectAccount || null;

  // Complete Microsoft authentication.
  useEffect(() => {
    if (
      !account ||
      interactionInProgress ||
      localStorage.getItem("access_token") ||
      completionStarted.current
    ) {
      return;
    }

    completionStarted.current = true;

    const completeLogin = async () => {
      setLoading(true);

      try {
        let tokenResponse;

        try {

          tokenResponse = await instance.acquireTokenSilent({
            ...apiTokenRequest,
            account,
          });
        } catch (error) {
          if (!(error instanceof InteractionRequiredAuthError)) {
            throw error;
          }

          // Request API permission interactively if necessary.
          sessionStorage.setItem("intellierp_microsoft_redirect", "1");
          await instance.acquireTokenRedirect({
            ...apiTokenRequest,
            account,
          });

          return;
        }

        if (!tokenResponse.accessToken) {
          throw new Error(
            "Microsoft access token not received."
          );
        }

        // Authenticate Microsoft user with Django.
        const djangoResponse = await api.post(
          "/auth/microsoft/",
          {
            access_token: tokenResponse.accessToken,
          }
        );

        const { access, refresh } = djangoResponse.data;

        if (!access || !refresh) {
          throw new Error(
            "IntelliERP JWT tokens were not received."
          );
        }

        localStorage.setItem("access_token", access);
        localStorage.setItem("refresh_token", refresh);

        api.defaults.headers.common.Authorization =
          `Bearer ${access}`;

        // Retrieve IntelliERP user profile.
        const userResponse = await api.get("/users/me/");

        const user = userResponse.data;

        // if (user.role !== "ADMIN") {
        //   throw new Error("Administrator access required.");
        // }
        const allowedRoles = ["ADMIN", "AUTHOR", "EDITOR", "VIEWER"];

        if (!allowedRoles.includes(user.role)) {
          throw new Error("Your IntelliERP account does not have a valid role.");
        }

        instance.setActiveAccount(account);

        message.success("Welcome to IntelliERP!");

        onLoginSuccess?.(user);

      } catch (error) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");

        delete api.defaults.headers.common.Authorization;

        completionStarted.current = false;

        console.error("Microsoft login error:", error);

        message.error(
          error.response?.data?.error ||
          error.response?.data?.detail ||
          error.message ||
          "Microsoft login failed."
        );

      } finally {
        setLoading(false);
      }
    };

    completeLogin();

  }, [
    account,
    instance,
    interactionInProgress,
    message,
    onLoginSuccess,
  ]);

  // Start Microsoft login only when the user clicks.
const handleLogin = async () => {
    if (loginStarted.current) return;

    loginStarted.current = true;
    setLoading(true);

    try {
        sessionStorage.setItem("intellierp_microsoft_redirect", "1");
        await instance.loginRedirect({
            scopes: ["openid", "profile", "email"],
            prompt: "select_account",
        });
    } catch (error) {
        console.error("Microsoft login failed:", error);

        loginStarted.current = false;
        setLoading(false);
    }
};


  // IntelliERP-only logout.
  // Do not sign out of the Microsoft session.
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    delete api.defaults.headers.common.Authorization;

    onLogout?.();

    message.success("Logged out successfully.");
  };

  const intellierpAuthenticated =
    !!localStorage.getItem("access_token");

  // Display loading during Microsoft redirect processing.
  if (
    loading ||
    interactionInProgress ||
    (account && !intellierpAuthenticated)
  ) {
    return (
      <div style={{ textAlign: "center", padding: 15 }}>
        <Spin />
        <p>Completing Microsoft sign-in...</p>
      </div>
    );
  }

  // Display logout button.
  if (intellierpAuthenticated) {
    return (
      <Button
        block
        onClick={handleLogout}
      >
        Sign out
      </Button>
    );
  }

  // Display Microsoft login button.
  return (
    <Button
      type="primary"
      block
      onClick={handleLogin}
      disabled={interactionInProgress}
    >
      Sign in with Microsoft
    </Button>
  );
}

export default MicrosoftLogin;
