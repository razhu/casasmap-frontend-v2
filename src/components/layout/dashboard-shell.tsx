"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Building2, BarChart3, MessageSquare, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProtectedRoute } from "@/components/auth/protected-route";

const NAV_ITEMS = [
  {
    href: "/dashboard/properties",
    icon: Building2,
    es: "Mis propiedades",
    en: "My properties",
  },
  {
    href: "/dashboard/analytics",
    icon: BarChart3,
    es: "Estadísticas",
    en: "Analytics",
  },
  {
    href: "/dashboard/inquiries",
    icon: MessageSquare,
    es: "Consultas",
    en: "Inquiries",
  },
  {
    href: "/dashboard/billing",
    icon: CreditCard,
    es: "Suscripción",
    en: "Billing",
  },
];

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const params = useParams();
  const pathname = usePathname();
  const locale = params.locale as string;
  const es = locale === "es";

  const getLocalePath = (path: string) => (es ? path : `/${locale}${path}`);

  const isActive = (href: string) => {
    const full = getLocalePath(href);
    return pathname === full || pathname?.startsWith(full + "/");
  };

  return (
    <ProtectedRoute>
      <div className="flex flex-col md:flex-row md:h-[calc(100vh-6.5rem)]">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex flex-col w-56 shrink-0 border-r border-border bg-background overflow-y-auto">
          <div className="p-4 flex flex-col gap-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-2">
              Dashboard
            </p>
            {NAV_ITEMS.map(({ href, icon: Icon, es: labelEs, en: labelEn }) => (
              <Link
                key={href}
                href={getLocalePath(href)}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive(href)
                    ? "bg-primary/10 text-primary"
                    : "text-foreground/70 hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {es ? labelEs : labelEn}
              </Link>
            ))}
          </div>
        </aside>

        {/* Mobile tab bar (in flow, below the navbar) */}
        <nav className="md:hidden flex shrink-0 overflow-x-auto border-b border-border bg-background">
          {NAV_ITEMS.map(({ href, icon: Icon, es: labelEs, en: labelEn }) => (
            <Link
              key={href}
              href={getLocalePath(href)}
              className={cn(
                "flex-1 min-w-fit flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors",
                isActive(href)
                  ? "text-primary border-primary"
                  : "text-muted-foreground border-transparent",
              )}
            >
              <Icon className="h-4 w-4" />
              {es ? labelEs : labelEn}
            </Link>
          ))}
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0 md:overflow-y-auto">
          <div className="max-w-5xl px-4 md:px-6 py-6 md:py-8">{children}</div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
