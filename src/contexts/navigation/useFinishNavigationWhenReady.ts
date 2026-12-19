import { useEffect } from "react";
import { useLocation } from "react-router";
import { useNavigationContext } from "./useNavigationContext";

export function useFinishNavigationWhenReady(ready: boolean) {
  const { pathname, search, hash } = useLocation();
  const { finishNavigation } = useNavigationContext();
  const target = `${pathname}${search}${hash}`;

  useEffect(() => {
    if (ready) finishNavigation(target);
  }, [ready, target, finishNavigation]);
}
