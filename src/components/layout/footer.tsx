"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export function Footer() {
  const params = useParams();
  const locale = (params.locale as string) || "es";

  const getLocalePath = (path: string) =>
    locale === "es" ? path : `/${locale}${path}`;

  return (
    <footer className="border-t border-border bg-muted/20 shrink-0">
      <div className="container mx-auto px-4 h-10 flex items-center justify-between text-xs text-muted-foreground">
        <span>© 2026 CasasMap · Bolivia</span>
        <div className="flex items-center gap-4">
          <Link href={getLocalePath("/pricing")} className="hover:text-foreground transition-colors">
            {locale === "es" ? "Precios" : "Pricing"}
          </Link>
          <Link href={getLocalePath("/forum")} className="hover:text-foreground transition-colors">
            {locale === "es" ? "Foro" : "Forum"}
          </Link>
          <Link href={getLocalePath("/properties/new")} className="hover:text-foreground transition-colors">
            {locale === "es" ? "Publicar" : "Publish"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
