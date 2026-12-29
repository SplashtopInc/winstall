import { useEffect, useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { FaGithub, FaMicrosoft } from "react-icons/fa";
import { FiX } from "react-icons/fi";
import useNativeDialog from "../hooks/useNativeDialog";
import styles from "../styles/loginPanel.module.scss";
import {
  getLastLoginProvider,
  setLastLoginProvider,
} from "../utils/lastLoginProvider";

export const LOGIN_PROVIDERS = [
  { id: "google", label: "Continue with Google", icon: FcGoogle },
  { id: "github", label: "Continue with GitHub", icon: FaGithub },
  { id: "azure-ad", label: "Continue with Microsoft", icon: FaMicrosoft },
];

export function LoginButtons({ onLogin, className, cardClassName }) {
  const [lastProvider, setLastProvider] = useState(null);

  useEffect(() => {
    setLastProvider(getLastLoginProvider());
  }, []);

  const handleLogin = (providerId) => {
    setLastLoginProvider(providerId);
    setLastProvider(providerId);
    onLogin(providerId);
  };

  const resolvedCardClassName = cardClassName ?? styles.loginCard;

  return (
    <div className={className ?? styles.loginButtons}>
      {LOGIN_PROVIDERS.map(({ id, label, icon: Icon }) => {
        const isLastUsed = id === lastProvider;

        return (
          <button
            key={id}
            type="button"
            className={resolvedCardClassName}
            onClick={() => handleLogin(id)}
          >
            <Icon />
            {label}
            {isLastUsed && (
              <span className={styles.lastUsedBadge}>Last used</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function LoginPanel({
  isOpen,
  onClose,
  onLogin,
  authError,
  title = "Login with your preferred provider",
  subtitle = "Create install packs and set up new PCs in minutes",
}) {
  const dialogProps = useNativeDialog({ isOpen, onClose });

  return (
    <dialog {...dialogProps} className={styles.modal} aria-label={title}>
      {isOpen && (
        <>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close"
          >
            <FiX />
          </button>

          <div className={styles.content}>
            <h3 className={styles.title}>{title}</h3>

            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}

            {authError && <p className={styles.authError}>{authError}</p>}

            <LoginButtons onLogin={onLogin} />
          </div>
        </>
      )}
    </dialog>
  );
}
