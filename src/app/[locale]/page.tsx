"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useSearchPropertiesQuery } from "@/lib/graphql/generated";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyCardSkeleton } from "@/components/ui/property-card-skeleton";
import { PropertyListMap } from "@/components/properties/property-list-map";
import { AuthModal } from "@/components/auth/auth-modal";
import { PropertyFilters, type PropertyFiltersValue } from "@/components/properties/property-filters";

export default function HomePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const es = locale === "es";

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [filters, setFilters] = useState<PropertyFiltersValue>({});
  const authReturnUrl = searchParams.get("returnUrl") || undefined;

  useEffect(() => {
    const authParam = searchParams.get("auth");
    if (authParam === "login" || authParam === "register") {
      setAuthModalMode(authParam as "login" | "register");
      setAuthModalOpen(true);
    }
  }, [searchParams]);

  const { data, loading } = useSearchPropertiesQuery({
    variables: {
      query: filters.query,
      filters: {
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        bedrooms: filters.bedrooms,
        bathrooms: filters.bathrooms,
        dealTypeId: filters.dealTypeId,
        cityId: filters.cityId,
      },
      page: 1,
      limit: 24,
    },
  });

  const properties = data?.searchProperties?.data || [];
  const total = data?.searchProperties?.meta?.total ?? 0;

  return (
    <div className="flex flex-col h-[calc(100vh-6.5rem)]">
      {/* Filter bar */}
      <div className="z-30 bg-background/95 backdrop-blur border-b border-border py-3 px-4 shrink-0">
        <div className="container mx-auto">
          <PropertyFilters onSearch={setFilters} />
        </div>
      </div>

      {/* Split layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left: map */}
        <div className="hidden lg:block w-[44%] xl:w-[48%] shrink-0 border-r border-border">
          <PropertyListMap properties={properties} locale={locale} cityCenter={filters.cityCenter} />
        </div>

        {/* Right: listings */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-2.5 border-b border-border shrink-0">
            <p className="text-sm text-muted-foreground">
              {loading ? (
                es ? "Cargando..." : "Loading..."
              ) : (
                <>
                  <span className="font-semibold text-foreground">{total}</span>
                  {" "}{es ? "propiedades" : "properties"}
                </>
              )}
            </p>
          </div>
          <div className="px-4 py-4">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 9 }).map((_, i) => (
                  <PropertyCardSkeleton key={i} />
                ))}
              </div>
            ) : properties.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {properties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-sm">
                {es ? "No hay propiedades disponibles" : "No properties available"}
              </div>
            )}
          </div>
        </div>
      </div>

      <AuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        defaultMode={authModalMode}
        returnUrl={authReturnUrl}
      />
    </div>
  );
}
