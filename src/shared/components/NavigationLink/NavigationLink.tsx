import type { ComponentProps, MouseEvent } from "react";
import { Link, useHref, useLocation } from "react-router";
import { useNavigationContext } from "../../../contexts/navigation";

type NavigationLinkProps = Omit<ComponentProps<typeof Link>, "download"> & {
  download?: never;
};

export function NavigationLink({
  to,
  onClick,
  target,
  ...props
}: NavigationLinkProps) {
  const href = useHref(to);
  const location = useLocation();
  const { beginNavigation } = useNavigationContext();
  const currentTarget = `${location.pathname}${location.search}${location.hash}`;

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (target !== undefined && target !== "_self")
    ) {
      return;
    }

    const destination = new URL(href, window.location.href);
    const targetLocation = `${destination.pathname}${destination.search}${destination.hash}`;

    if (
      destination.origin === window.location.origin &&
      targetLocation !== currentTarget
    ) {
      beginNavigation(targetLocation);
    }
  }

  return <Link {...props} to={to} target={target} onClick={handleClick} />;
}
