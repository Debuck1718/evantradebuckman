import type { ReactNode } from "react";

import { WorkspaceShell } from "../../components/identity/WorkspaceShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell requireAdmin>{children}</WorkspaceShell>;
}
