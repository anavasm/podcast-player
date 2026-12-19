import { useNavigationContext } from "../../../contexts/navigation";
import styles from "./NavigationIndicator.module.css";

export function NavigationIndicator() {
  const { isNavigating } = useNavigationContext();

  return (
    <span className={styles.container} role="status" aria-live="polite">
      {isNavigating && (
        <>
          <span className={styles.circle} aria-hidden="true" />
          <span className={styles.visuallyHidden} lang="es">
            Navigating...
          </span>
        </>
      )}
    </span>
  );
}
