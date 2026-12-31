import {
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  type Location,
} from "react-router";
import { frame } from "../content/site";
import { useCurrentPlace } from "../useCurrentPlace";
import { BottomBar } from "./BottomBar";
import { Footer } from "./Footer";
import { JumpBehavior } from "./JumpBehavior";
import { NameLine } from "./NameLine";
import { Sidebar } from "./Sidebar";

/**
 * What every page sits in. From 1024px: a 12-column grid, the sidebar on
 * columns 1–3 and the Cells block from column 4. The block is 48rem wide
 * where there's room, and shrinks between 1024px and about 1115px.
 * Below 1024px: one centred column, with the name line at its top on every
 * page but home. The bottom bar floats over it, and it leaves room at its end
 * for the bar. The footer ends every page.
 */
export function Frame() {
  const { pathname } = useLocation();
  const { section, barItem } = useCurrentPlace();
  return (
    <>
      {/* JumpBehavior must come before ScrollRestoration (see its comment). */}
      <JumpBehavior />
      <ScrollRestoration getKey={scrollKey} />

      <Link to={{ hash: "content" }} className="main-action skip-link">
        {frame.skipLink}
      </Link>

      <div className="mx-auto max-w-frame lg:grid lg:grid-cols-12 lg:gap-x-8 lg:px-10">
        <Sidebar current={section} />
        <div className="flex min-h-dvh flex-col page-margins pb-bar-room lg:col-span-9 lg:col-start-4 lg:px-0 lg:pb-0">
          <div className="mx-auto flex w-full max-w-cells flex-1 flex-col lg:mx-0">
            {/* The home page opens with the name itself, in the hero. */}
            {pathname !== "/" && <NameLine />}
            <main id="content" tabIndex={-1} className="flex-1">
              <Outlet />
            </main>
            <Footer />
          </div>
        </div>
      </div>
      <BottomBar current={barItem} />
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
