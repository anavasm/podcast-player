// src/shared/components/Header/Header.tsx

import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.headerContent}>
        <h1 className={styles.brand}>Podcaster</h1>
      </div>
    </header>
  );
}
