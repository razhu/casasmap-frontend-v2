"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Search, LayoutGrid, List } from "lucide-react";
import { useSearchPropertiesQuery } from "@/lib/graphql/generated";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyCardSkeleton } from "@/components/ui/property-card-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PropertyFilters, type PropertyFiltersValue } from "@/components/properties/property-filters";
import { PropertyListMap } from "@/components/properties/property-list-map";
import { SaveSearchButton } from "@/components/properties/save-search-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function PropertiesPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = params.locale as string;
  const es = locale === "es";
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const limit = 12;

  const [filters, setFilters] = useState<PropertyFiltersValue>({});

  useEffect(() => {
    const urlQuery = searchParams.get("q");
    const urlDealType = searchParams.get("dealType");
    if (urlQuery || urlDealType) {
      setFilters({
        query: urlQuery || undefined,
        dealTypeId: urlDealType ? parseInt(urlDealType) : undefined,
      });
    }
  }, [searchParams]);

  const { data, loading, error } = useSearchPropertiesQuery({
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
      page,
      limit,
    },
  });

  const handleSearch = (newFilters: PropertyFiltersValue) => {
    setFilters(newFilters);
    setPage(1);
  };

  const properties = data?.searchProperties?.data || [];
  const meta = data?.searchProperties?.meta;
  const hasActiveFilters = !!(
    filters.query ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.bedrooms ||
    filters.bathrooms ||
    filters.dealTypeId ||
    filters.cityId
  );

  return (
    <div className="flex flex-col h-[calc(100vh-6.5rem)]">
      {/* Filter bar */}
      <div className="z-30 bg-background/95 backdrop-blur border-b border-border py-3 px-4 shrink-0">
        <div className="container mx-auto">
          <PropertyFilters onSearch={handleSearch} />
        </div>
      </div>

      {/* Split layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left: map */}
        <div className="hidden lg:block w-[44%] xl:w-[48%] shrink-0 border-r border-border">
          <PropertyListMap properties={properties} locale={locale} cityCenter={filters.cityCenter} />
        </div>

        {/* Right: cards panel */}
        <div className="flex-1 overflow-y-auto">
          <div className="container mx-auto px-4 py-4 max-w-4xl">
            {/* Results header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {loading ? (
                  <p className="text-sm text-muted-foreground">
                    {es ? "Buscando..." : "Searching..."}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {meta?.total ?? 0}
                    </span>{" "}
                    {es ? "propiedades" : "properties"}
                  </p>
                )}
                {hasActiveFilters && (
                  <SaveSearchButton filters={filters} locale={locale} />
                )}
              </div>

              {/* Grid / List toggle */}
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "p-2 transition-colors",
                    viewMode === "grid"
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-muted-foreground"
                  )}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "p-2 transition-colors",
                    viewMode === "list"
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-muted-foreground"
                  )}
                  aria-label="List view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Cards / Table */}
            {loading ? (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <PropertyCardSkeleton key={i} />
                ))}
              </div>
            ) : error ? (
              <p className="text-destructive text-sm">
                {es ? "Error al cargar propiedades." : "Error loading properties."}
              </p>
            ) : properties.length === 0 ? (
              <EmptyState
                icon={Search}
                title={es ? "No se encontraron propiedades" : "No properties found"}
                description={es ? "Intenta ajustar tus filtros de búsqueda" : "Try adjusting your search filters"}
              />
            ) : viewMode === "grid" ? (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {properties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wide">
                      <th className="text-left py-2 pr-4 font-medium w-4"></th>
                      <th className="text-left py-2 pr-4 font-medium">{es ? "Dirección" : "Address"}</th>
                      <th className="text-left py-2 pr-4 font-medium">{es ? "Ciudad" : "City"}</th>
                      <th className="text-right py-2 pr-4 font-medium">USD</th>
                      <th className="text-right py-2 pr-4 font-medium">Bs.</th>
                      <th className="text-right py-2 pr-4 font-medium">{es ? "Dorm." : "Beds"}</th>
                      <th className="text-right py-2 pr-4 font-medium">{es ? "Baños" : "Baths"}</th>
                      <th className="text-right py-2 pr-0 font-medium">m²</th>
                    </tr>
                  </thead>
                  <tbody>
                    {properties.map((p) => {
                      const dealColors: Record<number, string> = { 1: "#F59E0B", 2: "#1F2937", 3: "#6B7280" };
                      const href = (() => {
                        const slug = locale === "en" ? p.slugEn : p.slug;
                        if (slug) return locale === "es" ? `/inmuebles/${slug}` : `/en/inmuebles/${slug}`;
                        return locale === "es" ? `/properties/${p.id}` : `/en/properties/${p.id}`;
                      })();
                      const city = p.address.split(",").slice(-1)[0]?.trim() ?? "";
                      return (
                        <tr key={p.id} className="border-b border-border/50 hover:bg-muted/40 transition-colors cursor-pointer" onClick={() => router.push(href)}>
                          <td className="py-2.5 pr-3">
                            <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: dealColors[p.dealTypeId] ?? "#6B7280" }} />
                          </td>
                          <td className="py-2.5 pr-4 max-w-[200px]">
                            <span className="truncate block text-foreground">{p.address}</span>
                          </td>
                          <td className="py-2.5 pr-4 text-muted-foreground whitespace-nowrap">{city}</td>
                          <td className="py-2.5 pr-4 text-right font-medium text-foreground whitespace-nowrap">
                            {p.priceUS ? `$${p.priceUS.toLocaleString()}` : "—"}
                          </td>
                          <td className="py-2.5 pr-4 text-right text-muted-foreground whitespace-nowrap">
                            {p.priceBS ? `${p.priceBS.toLocaleString()}` : "—"}
                          </td>
                          <td className="py-2.5 pr-4 text-right text-muted-foreground">{p.bedrooms ?? "—"}</td>
                          <td className="py-2.5 pr-4 text-right text-muted-foreground">{p.bathrooms ?? "—"}</td>
                          <td className="py-2.5 pr-0 text-right text-muted-foreground">{p.totalArea ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || loading}
                >
                  {es ? "Anterior" : "Previous"}
                </Button>
                <span className="text-sm text-muted-foreground px-2">
                  {page} / {meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  disabled={page === meta.totalPages || loading}
                >
                  {es ? "Siguiente" : "Next"}
                </Button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
