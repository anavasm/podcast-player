// src/shared/components/Header/Header.tsx

import { NavigationLink } from "../NavigationLink/NavigationLink";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        <NavigationLink to="/" className={styles.brand}>
          Podcaster
        </NavigationLink>
      </div>
    </header>
  );
}
