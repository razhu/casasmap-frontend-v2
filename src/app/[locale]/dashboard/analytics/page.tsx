"use client";

import { useParams, useRouter } from "next/navigation";
import { useMyPropertiesQuery } from "@/lib/graphql/generated";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, Eye, MousePointerClick, Heart } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AnalyticsOverviewPage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const es = locale === "es";

  const getLocalePath = (path: string) => (es ? path : `/${locale}${path}`);

  const { data, loading } = useMyPropertiesQuery({ variables: { page: 1, limit: 100 } });

  if (loading) {
    return (
      <DashboardShell>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44" />)}
          </div>
        </div>
      </DashboardShell>
    );
  }

  const properties = data?.myProperties.data || [];

  if (properties.length === 0) {
    return (
      <DashboardShell>
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{es ? "Estadísticas" : "Analytics"}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {es ? "Rendimiento de tus propiedades" : "Your property performance"}
          </p>
        </div>
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <BarChart3 className="h-10 w-10 mx-auto mb-4 text-muted-foreground/40" />
            <p className="text-muted-foreground mb-4 text-sm">
              {es ? "No tienes propiedades publicadas" : "You have no published properties"}
            </p>
            <Button size="sm" onClick={() => router.push(getLocalePath("/properties/new"))}>
              {es ? "Publicar propiedad" : "Publish property"}
            </Button>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{es ? "Estadísticas" : "Analytics"}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {es ? "Rendimiento de tus propiedades" : "Your property performance"}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {properties.map((property) => (
          <Card
            key={property.id}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => router.push(getLocalePath(`/dashboard/analytics/${property.id}`))}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-base line-clamp-2 leading-snug">
                {property.title}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {property.city?.name}
                {property.propertyType?.name && ` · ${property.propertyType.name}`}
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { icon: Eye,              label: es ? "Vistas"    : "Views",     value: property.analytics?.views     ?? 0 },
                  { icon: MousePointerClick, label: es ? "Clics"     : "Clicks",    value: property.analytics?.clicks    ?? 0 },
                  { icon: Heart,            label: es ? "Favoritos" : "Favorites", value: property.analytics?.favorites ?? 0 },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="text-center">
                    <Icon className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-sm font-bold">{value}</p>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="w-full text-xs">
                {es ? "Ver detalles" : "View details"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </DashboardShell>
  );
}
