import { useNavigate } from "react-router-dom";
import "./CustomerPageHeader.css";

export default function CustomerPageHeader({
  title,
  subtitle,
  actions = null,
  showBookNow = true,
}) {
  const navigate = useNavigate();

  return (
    <header className="customer-page-header">
      <div className="customer-page-header__inner">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {(actions || showBookNow) && (
          <div className="customer-page-header__actions">
            {actions || (
              <button
                type="button"
                className="customer-page-header__action"
                onClick={() => navigate("/book")}
              >
                Book now
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
