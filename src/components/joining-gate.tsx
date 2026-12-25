import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

const DECK_SEEN_KEY = "tgc.welcomeDeckSeen";
/** Pages that stay open while access is paused for unsigned documents. */
const OPEN_WHILE_HELD = ["/welcome", "/my-documents", "/profile", "/sign/"];

function seenThisSession() {
  try { return sessionStorage.getItem(DECK_SEEN_KEY) === "1"; } catch { return false; }
}

/**
 * While a member still has documents to sign, the welcome deck is the first thing they see
 * (once per visit), and past the deadline the Hub is closed to them apart from their documents.
 */
export function JoiningGate({ children }: { children: ReactNode }) {
  const status = useQuery(api.joining.status);
  const { pathname } = useLocation();
  if (!status || !status.open) return <>{children}</>;
  const open = OPEN_WHILE_HELD.some((p) => pathname === p || pathname.startsWith(p));
  if (status.onHold && !open) return <Navigate to="/welcome" replace />;
  if (pathname === "/" && !seenThisSession()) return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}
