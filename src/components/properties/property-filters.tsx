"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Search, ChevronDown, X, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useStatesQuery, useCitiesQuery } from "@/lib/graphql/generated";

export interface PropertyFiltersValue {
  query?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  dealTypeId?: number;
  cityId?: number;
  cityCenter?: { lat: number; lng: number };
}

interface PropertyFiltersProps {
  onSearch: (filters: PropertyFiltersValue) => void;
}

const DEAL_TYPES = [
  { id: 1, es: "Venta",       en: "Sale"        },
  { id: 2, es: "Alquiler",    en: "Rent"        },
  { id: 3, es: "Anticrético", en: "Anticretico" },
];

const BEDROOM_OPTIONS = [1, 2, 3, 4, 5];

// Bolivia countryId is 1 (only country in the seed)
const BOLIVIA_COUNTRY_ID = 1;

function FilterPill({
  label,
  active,
  children,
  open,
  onOpenChange,
}: {
  label: string;
  active: boolean;
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-sm font-medium transition-colors whitespace-nowrap",
            active
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-background border-border hover:border-primary/50 hover:text-primary text-foreground"
          )}
        >
          {label}
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              open && "rotate-180"
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        {children}
      </PopoverContent>
    </Popover>
  );
}

export function PropertyFilters({ onSearch }: PropertyFiltersProps) {
  const params = useParams();
  const locale = params.locale as string;
  const es = locale === "es";

  const [query, setQuery] = useState("");
  const [dealTypeId, setDealTypeId] = useState<number | undefined>();
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [bedrooms, setBedrooms] = useState<number | undefined>();
  const [selectedStateId, setSelectedStateId] = useState<number | undefined>();
  const [cityId, setCityId] = useState<number | undefined>();
  const [cityLabel, setCityLabel] = useState("");
  const [cityStep, setCityStep] = useState<"state" | "city">("state");

  // Pill open states
  const [dealOpen, setDealOpen] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [bedsOpen, setBedsOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);

  const { data: statesData } = useStatesQuery({
    variables: { countryId: BOLIVIA_COUNTRY_ID },
  });

  const { data: citiesData } = useCitiesQuery({
    variables: { stateId: selectedStateId ?? 0 },
    skip: !selectedStateId,
  });

  const states = statesData?.states ?? [];
  const cities = citiesData?.cities ?? [];

  const currentFilters = (): PropertyFiltersValue => ({
    query: query || undefined,
    dealTypeId,
    minPrice: minPrice ? parseFloat(minPrice) : undefined,
    maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
    bedrooms,
    cityId,
  });

  const applyFilters = () => {
    onSearch(currentFilters());
  };

  const handleClear = () => {
    setQuery("");
    setDealTypeId(undefined);
    setMinPrice("");
    setMaxPrice("");
    setBedrooms(undefined);
    setSelectedStateId(undefined);
    setCityId(undefined);
    setCityLabel("");
    setCityStep("state");
    onSearch({});
  };

  const priceLabel = () => {
    if (minPrice && maxPrice) return `$${minPrice}–$${maxPrice}`;
    if (minPrice) return `$${minPrice}+`;
    if (maxPrice) return `< $${maxPrice}`;
    return es ? "Precio" : "Price";
  };

  const dealLabel = () => {
    const dt = DEAL_TYPES.find((d) => d.id === dealTypeId);
    if (!dt) return es ? "Tipo" : "Type";
    return es ? dt.es : dt.en;
  };

  const bedsLabel = () => {
    if (!bedrooms) return es ? "Dormitorios" : "Bedrooms";
    return `${bedrooms}+ ${es ? "dorm." : "bd"}`;
  };

  const hasActiveFilters =
    !!query || !!dealTypeId || !!minPrice || !!maxPrice || !!bedrooms || !!cityId;

  // Close city popover and reset step when opening
  const handleCityOpenChange = (v: boolean) => {
    setCityOpen(v);
    if (v) setCityStep("state");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search input */}
      <div className="relative flex-1 min-w-48">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          className="pl-9 rounded-full h-9 text-sm"
          placeholder={es ? "Buscar por dirección, zona..." : "Search by address, area..."}
          value={query}
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            if (value === "" && query !== "") {
              onSearch({ ...currentFilters(), query: undefined });
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") applyFilters();
          }}
        />
      </div>

      {/* Tipo pill */}
      <FilterPill
        label={dealLabel()}
        active={!!dealTypeId}
        open={dealOpen}
        onOpenChange={setDealOpen}
      >
        <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
          {es ? "Tipo de operación" : "Deal type"}
        </p>
        <div className="flex flex-col gap-1">
          {DEAL_TYPES.map((dt) => (
            <button
              key={dt.id}
              onClick={() => {
                setDealTypeId(dealTypeId === dt.id ? undefined : dt.id);
                setDealOpen(false);
                onSearch({ ...currentFilters(), dealTypeId: dealTypeId === dt.id ? undefined : dt.id });
              }}
              className={cn(
                "text-left px-3 py-2 rounded-md text-sm transition-colors",
                dealTypeId === dt.id
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              {es ? dt.es : dt.en}
            </button>
          ))}
        </div>
      </FilterPill>

      {/* Precio pill */}
      <FilterPill
        label={priceLabel()}
        active={!!minPrice || !!maxPrice}
        open={priceOpen}
        onOpenChange={setPriceOpen}
      >
        <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
          {es ? "Rango de precio (USD)" : "Price range (USD)"}
        </p>
        <div className="flex gap-2">
          <Input
            type="number"
            placeholder={es ? "Mínimo" : "Min"}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="h-8 text-sm"
          />
          <Input
            type="number"
            placeholder={es ? "Máximo" : "Max"}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="h-8 text-sm"
          />
        </div>
        <Button
          size="sm"
          className="w-full mt-3"
          onClick={() => {
            setPriceOpen(false);
            applyFilters();
          }}
        >
          {es ? "Aplicar" : "Apply"}
        </Button>
      </FilterPill>

      {/* Dormitorios pill */}
      <FilterPill
        label={bedsLabel()}
        active={!!bedrooms}
        open={bedsOpen}
        onOpenChange={setBedsOpen}
      >
        <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
          {es ? "Dormitorios mínimo" : "Min bedrooms"}
        </p>
        <div className="flex gap-1.5 flex-wrap">
          {BEDROOM_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => {
                const next = bedrooms === n ? undefined : n;
                setBedrooms(next);
                setBedsOpen(false);
                onSearch({ ...currentFilters(), bedrooms: next });
              }}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium border transition-colors",
                bedrooms === n
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:border-primary/50"
              )}
            >
              {n}+
            </button>
          ))}
        </div>
      </FilterPill>

      {/* Ciudad pill (state → city cascade) */}
      <FilterPill
        label={cityLabel || (es ? "Ciudad" : "City")}
        active={!!cityId}
        open={cityOpen}
        onOpenChange={handleCityOpenChange}
      >
        {cityStep === "state" ? (
          <>
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              {es ? "Departamento" : "Department"}
            </p>
            <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
              {states.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedStateId(s.id);
                    setCityStep("city");
                  }}
                  className="text-left px-3 py-1.5 rounded-md text-sm hover:bg-muted transition-colors"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => setCityStep("state")}
              className="flex items-center gap-1 text-xs text-muted-foreground mb-2 hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              {states.find((s) => s.id === selectedStateId)?.name}
            </button>
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              {es ? "Ciudad" : "City"}
            </p>
            <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
              {cities.length === 0 && (
                <p className="text-sm text-muted-foreground px-3 py-2">
                  {es ? "Cargando..." : "Loading..."}
                </p>
              )}
              {cities.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCityId(c.id);
                    setCityLabel(c.name);
                    setCityOpen(false);
                    const cityCenter = c.latitude && c.longitude
                      ? { lat: c.latitude, lng: c.longitude }
                      : undefined;
                    onSearch({ ...currentFilters(), cityId: c.id, cityCenter });
                  }}
                  className={cn(
                    "text-left px-3 py-1.5 rounded-md text-sm transition-colors",
                    cityId === c.id
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </>
        )}
      </FilterPill>

      {/* Search + Clear */}
      <Button size="sm" className="rounded-full" onClick={applyFilters}>
        {es ? "Buscar" : "Search"}
      </Button>
      {hasActiveFilters && (
        <button
          onClick={handleClear}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive transition-colors"
        >
          <X className="h-3.5 w-3.5" />
          {es ? "Limpiar" : "Clear"}
        </button>
      )}
    </div>
  );
}
