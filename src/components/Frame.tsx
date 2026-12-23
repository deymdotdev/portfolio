import { Link, Outlet, ScrollRestoration, type Location } from "react-router";
import { frame } from "../content/site";
import { Footer } from "./Footer";
import { JumpBehavior } from "./JumpBehavior";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * What every page sits in. From 1024px: a 12-column grid, the sidebar on
 * columns 1–3 and the 48rem Cells block from column 4 (column 5 from 1280px,
 * which leaves an empty column beside the sidebar). Below 1024px: the fixed
 * top bar and one centred column. The footer ends every page.
 */
export function Frame() {
  return (
    <>
      {/* JumpBehavior must come before ScrollRestoration (see its comment). */}
      <JumpBehavior />
      <ScrollRestoration getKey={scrollKey} />

      <Link to={{ hash: "content" }} className="main-action skip-link">
        {frame.skipLink}
      </Link>
      <TopBar />

      <div className="mx-auto max-w-frame lg:grid lg:grid-cols-12 lg:gap-x-8 lg:px-10">
        <Sidebar />
        <div className="flex min-h-dvh flex-col px-6 pt-top-bar sm:px-10 lg:col-span-9 lg:col-start-4 lg:px-0 lg:pt-0 xl:col-span-8 xl:col-start-5">
          <div className="mx-auto flex w-full max-w-cells flex-1 flex-col lg:mx-0">
            <main id="content" tabIndex={-1} className="flex-1">
              <Outlet />
            </main>
            <Footer />
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * Entries React Router didn't create (the first page, or a hash typed into
 * the address bar) all share the key "default", so it would restore one
 * entry's scroll position on another. Those are keyed by their address.
 */
function scrollKey(location: Location) {
  return location.key === "default"
    ? location.pathname + location.hash
    : location.key;
}
