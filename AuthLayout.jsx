import "../styles/authLayout.css";

const AuthLayout = ({ title, subtitle, children }) => {
  return (
    <div className="auth-shell">
      <div className="auth-brand-panel">
        <div className="auth-brand-panel__ring" aria-hidden="true" />
        <div className="auth-brand-panel__content">
          <span className="auth-brand-panel__eyebrow">RePlate AI</span>
          <h1 className="auth-brand-panel__headline">
            Food doesn't
            <br />
            have to go to waste.
          </h1>
          <p className="auth-brand-panel__sub">
            Connecting restaurants, NGOs, and volunteers so surplus food reaches people before it spoils.
          </p>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-card">
          <h2 className="auth-form-card__title">{title}</h2>
          {subtitle && <p className="auth-form-card__subtitle">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
