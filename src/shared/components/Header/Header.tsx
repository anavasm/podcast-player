import { NavigationLink } from "../NavigationLink/NavigationLink";
import { NavigationIndicator } from "../NavigationIndicator/NavigationIndicator";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        <NavigationLink to="/" className={styles.brand}>
          Podcaster
        </NavigationLink>
        <NavigationIndicator />
      </div>
    </header>
  );
}
