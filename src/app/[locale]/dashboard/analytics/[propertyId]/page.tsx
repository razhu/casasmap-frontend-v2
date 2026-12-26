"use client";

import { useParams, useRouter } from "next/navigation";
import { usePropertyQuery } from "@/lib/graphql/generated";
import { PropertyAnalyticsDashboard } from "@/components/analytics/property-analytics-dashboard";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function PropertyAnalyticsPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = params.propertyId as string;
  const locale = params.locale as string;
  const es = locale === "es";
  const getLocalePath = (path: string) => (es ? path : `/${locale}${path}`);

  const { data, loading } = usePropertyQuery({
    variables: { id: propertyId },
  });

  if (loading) {
    return (
      <DashboardShell>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </DashboardShell>
    );
  }

  const property = data?.property;

  if (!property) {
    return (
      <DashboardShell>
        <p className="text-center text-muted-foreground">
          {es ? "Propiedad no encontrada" : "Property not found"}
        </p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(getLocalePath("/dashboard/analytics"))}
              className="mb-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {es ? "Volver a Estadísticas" : "Back to Analytics"}
            </Button>
            <h1 className="text-2xl font-bold">{property.title}</h1>
            <p className="text-muted-foreground">{property.address}</p>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              router.push(getLocalePath(`/properties/${property.id}`))
            }
          >
            {es ? "Ver Anuncio" : "View listing"}
          </Button>
        </div>

        {/* Analytics Dashboard */}
        <PropertyAnalyticsDashboard propertyId={propertyId} />
      </div>
    </DashboardShell>
  );
}
