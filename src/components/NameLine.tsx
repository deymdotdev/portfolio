import { OwnerName } from "./OwnerName";

/**
 * The owner's name at the top of the case study and the 404 below 1024px, for
 * a visitor who opens a shared link there. It scrolls away. Its hairline
 * answers the one over the footer, so the page opens and closes the same way.
 */
export function NameLine() {
  return (
    <header className="border-b border-hairline py-6 lg:hidden">
      <OwnerName />
    </header>
  );
}
