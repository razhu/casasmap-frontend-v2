"use client";

import { useState, useCallback, useEffect } from "react";
import Map, { Marker, Popup, NavigationControl } from "react-map-gl";
import Link from "next/link";
import { APP_CONFIG } from "@/config/app.config";
import "mapbox-gl/dist/mapbox-gl.css";

interface MapProperty {
  id: string;
  slug?: string | null;
  slugEn?: string | null;
  title: string;
  address: string;
  priceUS?: number | null;
  priceBS?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  dealTypeId: number;
}

interface PropertyListMapProps {
  properties: MapProperty[];
  locale: string;
  cityCenter?: { lat: number; lng: number };
}

const DEAL_COLORS: Record<number, string> = {
  1: "#F59E0B", // Venta — amber primary
  2: "#1F2937", // Alquiler — charcoal
  3: "#6B7280", // Anticrético — slate
};

export function PropertyListMap({ properties, locale, cityCenter }: PropertyListMapProps) {
  const { token } = APP_CONFIG.services.mapbox;
  const { defaultCenter, defaultZoom } = APP_CONFIG.map;

  const withCoords = properties.filter((p) => p.latitude && p.longitude);

  const [selected, setSelected] = useState<MapProperty | null>(null);
  const [viewState, setViewState] = useState({
    longitude: cityCenter?.lng ?? defaultCenter.lng,
    latitude: cityCenter?.lat ?? defaultCenter.lat,
    zoom: cityCenter ? 12 : (withCoords.length > 0 ? 11 : defaultZoom),
  });

  const handleMarkerClick = useCallback((p: MapProperty) => {
    setSelected((prev) => (prev?.id === p.id ? null : p));
  }, []);

  const getPropertyUrl = (p: MapProperty) => {
    const slug = locale === "en" ? p.slugEn : p.slug;
    if (slug) return locale === "es" ? `/inmuebles/${slug}` : `/en/inmuebles/${slug}`;
    return locale === "es" ? `/properties/${p.id}` : `/en/properties/${p.id}`;
  };

  const formatPrice = (p: MapProperty) => {
    if (p.priceUS) return `$${p.priceUS.toLocaleString()}`;
    if (p.priceBS) return `Bs. ${p.priceBS.toLocaleString()}`;
    return locale === "es" ? "Consultar" : "On request";
  };

  if (!token) {
    return (
      <div className="h-full flex items-center justify-center bg-muted rounded-xl">
        <p className="text-sm text-muted-foreground">
          {locale === "es" ? "Mapa no disponible" : "Map unavailable"}
        </p>
      </div>
    );
  }

  // Update map when cityCenter changes
  useEffect(() => {
    if (cityCenter) {
      setViewState({
        longitude: cityCenter.lng,
        latitude: cityCenter.lat,
        zoom: 12,
      });
    }
  }, [cityCenter]);

  return (
    <Map
      mapboxAccessToken={token}
      {...viewState}
      onMove={(evt) => setViewState(evt.viewState)}
      style={{ width: "100%", height: "100%" }}
      mapStyle="mapbox://styles/mapbox/light-v11"
      onClick={() => setSelected(null)}
    >
      <NavigationControl position="top-right" />

      {withCoords.map((p) => (
        <Marker
          key={p.id}
          longitude={p.longitude!}
          latitude={p.latitude!}
          anchor="bottom"
          onClick={(e) => {
            e.originalEvent.stopPropagation();
            handleMarkerClick(p);
          }}
        >
          <div
            style={{ backgroundColor: DEAL_COLORS[p.dealTypeId] ?? "#1B6B7B" }}
            className="px-2 py-0.5 rounded-full text-white text-xs font-semibold shadow cursor-pointer hover:scale-110 transition-transform"
          >
            {p.priceUS
              ? `$${(p.priceUS / 1000).toFixed(0)}k`
              : p.priceBS
              ? `Bs.${(p.priceBS / 1000).toFixed(0)}k`
              : "•"}
          </div>
        </Marker>
      ))}

      {selected && selected.latitude && selected.longitude && (
        <Popup
          longitude={selected.longitude}
          latitude={selected.latitude}
          anchor="bottom"
          offset={24}
          closeButton={false}
          onClose={() => setSelected(null)}
          className="!p-0 !rounded-xl overflow-hidden"
        >
          <Link
            href={getPropertyUrl(selected)}
            className="block p-3 min-w-[180px] max-w-[220px] hover:bg-muted/50 transition-colors"
          >
            <p className="font-semibold text-sm">{formatPrice(selected)}</p>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
              {selected.address}
            </p>
          </Link>
        </Popup>
      )}
    </Map>
  );
}
