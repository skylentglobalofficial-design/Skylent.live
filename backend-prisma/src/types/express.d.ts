import type { UserRole } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole;
        organizationId?: string | null;
      };
      organizationId?: string;
      /** Tenant to attribute an audit row to (set by handlers for Super Admin). */
      auditOrganizationId?: string | null;
    }
  }
}
