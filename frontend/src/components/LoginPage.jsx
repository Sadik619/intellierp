
    import EmployeeLogin from "./EmployeeLogin";
    import MicrosoftLogin from "./MicrosoftLogin";
    import "./LoginPage.css";

    function LoginPage({ onLoginSuccess, redirectAccount }) {
    return (
        <div className="erp-login-page">

        {/* LEFT BRANDING PANEL */}
        <section className="erp-left-panel">

            <div className="erp-brand">
            <h1>IntelliERP</h1>
            <p>Intelligent Enterprise Management</p>
            </div>

            <div className="erp-image-container">
            <img
                src="/images/intellierp-illustration.png"
                alt="ERP dashboard and warehouse"
                onError={(e) => {
                console.error("ERP illustration failed to load:", e.currentTarget.src);
                }}
            />
            </div>

            <div className="erp-left-footer">
            Intelligent business management powered by AI
            </div>

        </section>

        {/* RIGHT LOGIN PANEL */}
        <section className="erp-right-panel">

            <div className="erp-login-card">

            <h2>Sign in to your account</h2>

            {/* EMPLOYEE LOGIN */}
            <div className="erp-employee-form">
                <EmployeeLogin
                onLoginSuccess={onLoginSuccess}
                compact
                />
            </div>

            <div className="erp-or-divider">
                <span>OR</span>
            </div>

            {/* MICROSOFT ADMIN LOGIN */}
            <div className="erp-microsoft-section">
                <MicrosoftLogin
                redirectAccount={redirectAccount}
                onLoginSuccess={onLoginSuccess}
                />
            </div>

            </div>

        </section>

        </div>
    );
    }

    export default LoginPage;
