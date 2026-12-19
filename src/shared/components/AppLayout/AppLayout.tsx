import { Outlet } from "react-router";
import styles from "./AppLayout.module.css";
import { Header } from "../Header/Header";

export function AppLayout() {
  return (
    <div className={styles.appShell}>
      <Header />
      <main className={styles.mainContent}>
        <div className={styles.contentWidth}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
