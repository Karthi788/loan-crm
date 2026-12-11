"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Closes the nearest <details> element when the route changes.
 * Used by the responsive admin menu so choosing a link also dismisses the menu.
 */
export function CloseDetailsOnNavigate() {
  const pathname = usePathname();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    ref.current?.closest("details")?.removeAttribute("open");
  }, [pathname]);

  return <span ref={ref} className="hidden" aria-hidden="true" />;
}
