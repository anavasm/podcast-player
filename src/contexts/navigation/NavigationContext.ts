import { createContext } from "react";

export type NavigationContextType = {
  isNavigating: boolean;
  beginNavigation: (target: string) => void;
  finishNavigation: (target: string) => void;
};

export const NavigationContext = createContext<NavigationContextType | null>(
  null,
);
