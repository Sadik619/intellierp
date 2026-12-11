
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MsalProvider } from "@azure/msal-react";
import { App as AntdApp, Spin } from "antd";

import { msalInstance } from "./auth/msalConfig";
import App from "./App.jsx";
import "./index.css";

const root = createRoot(document.getElementById("root"));

async function startApplication() {
  try {
    // Initialize Microsoft authentication.
    await msalInstance.initialize();

    // Process the Microsoft redirect response.
    const response = await msalInstance.handleRedirectPromise();

    if (response?.account) {
      msalInstance.setActiveAccount(response.account);

      console.log(
        "Microsoft login successful:",
        response.account.username
      );
    }

    // Restore a cached Microsoft account if available.
    // This does not automatically authenticate into IntelliERP.
    const accounts = msalInstance.getAllAccounts();

    if (!msalInstance.getActiveAccount() && accounts.length > 0) {
      msalInstance.setActiveAccount(accounts[0]);
    }

    // Render application after MSAL initialization.
    root.render(
      <StrictMode>
        <MsalProvider instance={msalInstance}>
          <AntdApp>
            <App
              microsoftRedirectAccount={response?.account || null}
            />
          </AntdApp>
        </MsalProvider>
      </StrictMode>
    );

  } catch (error) {
    console.error(
      "Unable to initialize Microsoft authentication:",
      error
    );

    root.render(
      <div style={{ padding: 30, textAlign: "center" }}>
        <h3>IntelliERP Authentication Error</h3>
        <p>Unable to initialize Microsoft authentication.</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }
}

// Initial loading screen.
root.render(
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
      gap: 15,
    }}
  >
    <Spin size="large" />
    <p>Initializing IntelliERP...</p>
  </div>
);

startApplication();
