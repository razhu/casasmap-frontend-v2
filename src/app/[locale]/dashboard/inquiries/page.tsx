"use client";

import { useParams, useRouter } from "next/navigation";
import { useMyPropertiesQuery } from "@/lib/graphql/generated";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MessageSquare, Phone, Mail } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function ReceivedInquiriesPage() {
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
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </DashboardShell>
    );
  }

  const properties = data?.myProperties.data || [];
  const totalInquiries = properties.reduce((sum, p) => sum + (p.analytics?.inquiries ?? 0), 0);

  if (properties.length === 0) {
    return (
      <DashboardShell>
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{es ? "Consultas" : "Inquiries"}</h1>
        </div>
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <MessageSquare className="h-10 w-10 mx-auto mb-4 text-muted-foreground/40" />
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
        <h1 className="text-2xl font-bold">{es ? "Consultas" : "Inquiries"}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {es
            ? "Mensajes de personas interesadas en tus propiedades"
            : "Messages from people interested in your properties"}
        </p>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: es ? "Propiedades" : "Properties", value: properties.length },
          { label: es ? "Total consultas" : "Total inquiries", value: totalInquiries },
          {
            label: es ? "Promedio" : "Average",
            value: properties.length > 0 ? (totalInquiries / properties.length).toFixed(1) : "0",
          },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="pt-5 pb-4">
              <p className="text-xs text-muted-foreground mb-1">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Properties list */}
      <div className="space-y-3">
        {properties.map((property) => {
          const count = property.analytics?.inquiries ?? 0;
          return (
            <Card key={property.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base line-clamp-1">{property.title}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{property.address}</p>
                  </div>
                  <Badge variant={count > 0 ? "default" : "secondary"} className="shrink-0">
                    {count} {es ? (count === 1 ? "consulta" : "consultas") : (count === 1 ? "inquiry" : "inquiries")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {property.analytics?.inquiries ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {property.analytics?.phoneClicks ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {property.analytics?.emailClicks ?? 0}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => router.push(getLocalePath(`/messages?property=${property.id}`))}
                  >
                    {es ? "Ver mensajes" : "View messages"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Info tip */}
      <Card className="mt-6 border-primary/20 bg-primary/5">
        <CardContent className="pt-5 pb-4">
          <div className="flex gap-3">
            <MessageSquare className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-sm text-foreground/80">
              {es
                ? "Las propiedades que responden en menos de 24 horas tienen 3× más probabilidades de cerrar."
                : "Properties that respond within 24 hours are 3× more likely to close."}
            </p>
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
