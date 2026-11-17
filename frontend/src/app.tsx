import type { MouseEvent } from "react";
import { appRoutes, useAppRoute } from "./routes";
import { SpecificationPage } from "./pages/specifications/specification-page";
import { RunMonitorPage } from "./pages/runs/run-monitor-page";
import { FindingsReviewPage } from "./pages/findings/findings-review-page";
import { ExportPage } from "./pages/exports/export-page";

export function App() {
  const { route, navigate } = useAppRoute();

  function handleNavigation(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigate(event.currentTarget.pathname);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Governed synthetic screening</p>
          <h1>Sensitive Lens</h1>
        </div>
        <span className="environment-badge">Part 1A · AI off</span>
      </header>

      <nav className="screen-nav" aria-label="Main navigation">
        {appRoutes.map((item) => (
          <a
            aria-current={route.path === item.path ? "page" : undefined}
            className={route.path === item.path ? "active" : ""}
            href={item.path}
            key={item.path}
            onClick={handleNavigation}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <section aria-labelledby="screen-title" className="screen-card">
        <p className="eyebrow">Sensitive Lens workspace</p>
        <h2 id="screen-title">{route.label}</h2>
        {route.path === "/specifications" && <SpecificationPage />}
        {route.path === "/runs" && <RunMonitorPage />}
        {route.path === "/findings" && <FindingsReviewPage />}
        {route.path === "/export" && <ExportPage />}
      </section>
    </main>
  );
}
