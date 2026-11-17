import { useEffect, useState } from "react";

export const appRoutes = [
  {
    path: "/specifications",
    label: "Specification",
    description:
      "Create a draft specification, review policy choices, then lock the execution basis.",
  },
  {
    path: "/runs",
    label: "Run monitor",
    description:
      "Monitor generation runs and inspect their current record counts and status.",
  },
  {
    path: "/findings",
    label: "Findings review",
    description:
      "Review failed checks, record dispositions, and require correction plus revalidation.",
  },
  {
    path: "/export",
    label: "Export",
    description:
      "Export only records that completed validation and reached the releasable state.",
  },
] as const;

export type AppRoute = (typeof appRoutes)[number];

export function resolveRoute(pathname: string): AppRoute {
  return appRoutes.find((route) => route.path === pathname) ?? appRoutes[0];
}

export function useAppRoute(): {
  route: AppRoute;
  navigate: (path: string) => void;
} {
  const [route, setRoute] = useState(() => resolveRoute(window.location.pathname));

  useEffect(() => {
    const updateRoute = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener("popstate", updateRoute);
    return () => window.removeEventListener("popstate", updateRoute);
  }, []);

  function navigate(path: string) {
    window.history.pushState(null, "", path);
    setRoute(resolveRoute(path));
  }

  return { route, navigate };
}
