
import { PublicClientApplication } from "@azure/msal-browser";

export const msalConfig = {
    auth: {
        clientId: import.meta.env.VITE_MICROSOFT_CLIENT_ID,
        authority:
            import.meta.env.VITE_MICROSOFT_AUTHORITY ||
            "https://login.microsoftonline.com/common",
        redirectUri:
            import.meta.env.VITE_MICROSOFT_REDIRECT_URI ||
            window.location.origin,
    },
    cache: {
        cacheLocation: "sessionStorage",
        storeAuthStateInCookie: false,
    },
};

export const loginRequest = {
    scopes: ["openid", "profile", "email"],
};

export const apiTokenRequest = {
    scopes: [
        "api://61827015-236f-435e-8b13-ff937c563ae2/access_as_user",
    ],
};

export const msalInstance = new PublicClientApplication(msalConfig);
