import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { NavigationContext } from "./NavigationContext";

export function NavigationProvider({ children }: PropsWithChildren) {
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  const beginNavigation = useCallback((target: string) => {
    setPendingTarget(target);
  }, []);

  const finishNavigation = useCallback((target: string) => {
    setPendingTarget((current) => (current === target ? null : current));
  }, []);

  useEffect(() => {
    function handlePopState() {
      const { pathname, search, hash } = window.location;

      beginNavigation(`${pathname}${search}${hash}`);
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [beginNavigation]);

  const value = useMemo(() => {
    return {
      isNavigating: pendingTarget !== null,
      beginNavigation,
      finishNavigation,
    };
  }, [pendingTarget, beginNavigation, finishNavigation]);

  return <NavigationContext value={value}>{children}</NavigationContext>;
}
