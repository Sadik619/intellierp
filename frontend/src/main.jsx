import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MsalProvider, useMsal } from "@azure/msal-react";
import { InteractionStatus } from "@azure/msal-browser";
import { App as AntdApp, Spin } from "antd";

import { msalInstance } from "./auth/msalConfig";
import App from "./App.jsx";
import "./index.css";

function MsalApp() {
  const { instance, accounts, inProgress } = useMsal();

  const [redirectAccount, setRedirectAccount] = useState(null);
  const [redirectChecked, setRedirectChecked] = useState(false);

  useEffect(() => {
    if (inProgress !== InteractionStatus.None) {
      return;
    }

    const pendingRedirect =
      sessionStorage.getItem("intellierp_microsoft_redirect") === "1";

    if (pendingRedirect) {
      sessionStorage.removeItem("intellierp_microsoft_redirect");

      const account =
        instance.getActiveAccount() || accounts[0] || null;

      setRedirectAccount(account);
    }

    setRedirectChecked(true);
  }, [inProgress, instance, accounts]);

  if (!redirectChecked) {
    return <Spin fullscreen description="Checking Microsoft login..." />;
  }

  return <App microsoftRedirectAccount={redirectAccount} />;
}

const root = createRoot(document.getElementById("root"));

root.render(
  <StrictMode>
    <MsalProvider instance={msalInstance}>
      <AntdApp>
        <MsalApp />
      </AntdApp>
    </MsalProvider>
  </StrictMode>
);