"use client";

import { useParams, useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import "yet-another-react-lightbox/styles.css";
import {
  ArrowLeft,
  Share2,
  FileDown,
  Phone,
  MapPin,
  Images,
} from "lucide-react";
import {
  usePropertyBySlugQuery,
  useSearchPropertiesQuery,
  useGeneratePropertyFlyerMutation,
} from "@/lib/graphql/generated";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PropertyCard } from "@/components/properties/property-card";
import { FavoriteButton } from "@/components/properties/favorite-button";
import { MessageButton } from "@/components/messaging/message-button";
import { DeletePropertyDialog } from "@/components/properties/delete-property-dialog";
import { useAuthStore } from "@/store/auth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

const DEAL_TYPE_LABELS: Record<number, { es: string; en: string }> = {
  1: { es: "Venta",       en: "Sale"        },
  2: { es: "Alquiler",    en: "Rent"        },
  3: { es: "Anticrético", en: "Anticretico" },
};

const FEATURE_LIST = [
  { key: "pool",     es: "Piscina",   en: "Pool"     },
  { key: "balcony",  es: "Balcón",    en: "Balcony"  },
  { key: "terrace",  es: "Terraza",   en: "Terrace"  },
  { key: "security", es: "Seguridad", en: "Security" },
  { key: "storage",  es: "Depósito",  en: "Storage"  },
] as const;

export default function PropertySlugPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const locale = (params.locale as string) || "es";
  const slug = params.slug as string;
  const es = locale === "es";

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const { user } = useAuthStore();
  const { toast } = useToast();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const { data, loading, error } = usePropertyBySlugQuery({
    variables: { slug, locale },
  });

  const [generateFlyer, { loading: generatingFlyer }] =
    useGeneratePropertyFlyerMutation();

  const { data: similarData } = useSearchPropertiesQuery({
    variables: { filters: { cityId: data?.propertyBySlug?.cityId }, page: 1, limit: 5 },
    skip: !data?.propertyBySlug?.cityId,
  });

  const getLocalePath = (path: string) =>
    es ? path : `/${locale}${path}`;

  // Map init
  useEffect(() => {
    if (!data?.propertyBySlug || !mapContainer.current || mapRef.current) return;
    const { latitude, longitude } = data.propertyBySlug;
    if (!latitude || !longitude) return;

    mapRef.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [longitude, latitude],
      zoom: 14,
    });
    new mapboxgl.Marker({ color: "#1B6B7B" })
      .setLngLat([longitude, latitude])
      .addTo(mapRef.current);
    mapRef.current.addControl(new mapboxgl.NavigationControl(), "top-right");

    return () => { mapRef.current?.remove(); mapRef.current = null; };
  }, [data]);

  const handleDownloadFlyer = async () => {
    if (!data?.propertyBySlug) return;
    if (!user) {
      router.push(`${getLocalePath("/login")}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    try {
      const result = await generateFlyer({ variables: { propertyId: data.propertyBySlug.id } });
      const url = result.data?.generatePropertyFlyer;
      if (url) {
        window.open(url, "_blank");
        toast({ title: es ? "Volante generado" : "Flyer generated" });
      } else {
        toast({
          title: "Error",
          description: result.error?.message || (es ? "No se pudo generar" : "Could not generate"),
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">
          {es ? "Cargando..." : "Loading..."}
        </div>
      </div>
    );
  }

  if (error || !data?.propertyBySlug) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">
            {es ? "Propiedad no encontrada" : "Property not found"}
          </p>
          <Button onClick={() => router.push(getLocalePath("/properties"))}>
            {es ? "Volver a Propiedades" : "Back to Properties"}
          </Button>
        </div>
      </div>
    );
  }

  const property = data.propertyBySlug;
  const title = es ? property.title : (property.titleEn || property.title);
  const description = es ? property.description : (property.descriptionEn || property.description);
  const isOwner = user?.id === property.userId;

  const images = [...(property.media || [])]
    .filter((m) => m.type === "IMAGE")
    .sort((a, b) => a.order - b.order);

  const videos = (property.media || []).filter((m) => m.type === "VIDEO");

  const slides = images.map((img) => ({ src: img.url }));

  const dealLabel = DEAL_TYPE_LABELS[property.dealTypeId];

  const formatPrice = (usd?: number | null, bs?: number | null) => {
    if (usd) return `$${usd.toLocaleString()}`;
    if (bs) return `Bs. ${bs.toLocaleString()}`;
    return es ? "Precio a consultar" : "Price on request";
  };

  const formatDate = (d?: any) => {
    if (!d) return "-";
    return new Date(d).toLocaleDateString(es ? "es-BO" : "en-US", {
      year: "numeric", month: "long", day: "numeric",
    });
  };

  const metaParts: string[] = [];
  if (property.bedrooms) metaParts.push(es ? `${property.bedrooms} dorm.` : `${property.bedrooms} bd`);
  if (property.bathrooms) metaParts.push(es ? `${property.bathrooms} baños` : `${property.bathrooms} ba`);
  if (property.totalArea) metaParts.push(`${property.totalArea} m²`);

  const openLightbox = (idx: number) => { setLightboxIndex(idx); setLightboxOpen(true); };

  const similarProperties = (similarData?.searchProperties?.data || [])
    .filter((p) => p.id !== property.id)
    .slice(0, 4);

  return (
    <div className="min-h-screen pt-16 pb-16">
      <div className="container mx-auto max-w-6xl px-4 py-6">

        {/* Top bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {es ? "Volver" : "Back"}
          </button>
          <div className="flex items-center gap-2">
            <FavoriteButton propertyId={property.id} locale={locale} />
            <Button variant="outline" size="sm">
              <Share2 className="h-4 w-4 mr-1.5" />
              {es ? "Compartir" : "Share"}
            </Button>
          </div>
        </div>

        {/* ── Hero Gallery (1 + 4) ─────────────────────────────────────── */}
        {images.length === 0 ? (
          <div className="h-[420px] bg-muted rounded-xl flex items-center justify-center mb-6">
            <Images className="h-16 w-16 text-muted-foreground/30" />
          </div>
        ) : (
          <div className="grid grid-cols-3 grid-rows-2 gap-2 h-[420px] mb-6 rounded-xl overflow-hidden">
            {/* Main large image — spans 2 cols × 2 rows */}
            <button
              className="col-span-2 row-span-2 relative overflow-hidden group"
              onClick={() => openLightbox(0)}
            >
              <Image
                src={images[0].url}
                alt={title ?? ""}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 67vw"
                priority
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
            </button>

            {/* 4 small images */}
            {[1, 2, 3, 4].map((i) => {
              const img = images[i];
              const isLast = i === 4;
              const extraCount = images.length - 5;
              return (
                <button
                  key={i}
                  className="relative overflow-hidden group"
                  onClick={() => openLightbox(img ? i : 0)}
                >
                  {img ? (
                    <>
                      <Image
                        src={img.url}
                        alt={`${title} ${i + 1}`}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        sizes="200px"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                      {isLast && extraCount > 0 && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="text-white font-semibold text-lg">+{extraCount}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-muted" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ── Main layout: tabs (left) + sidebar (right) ────────────────── */}
        <div className="flex gap-8 items-start">

          {/* Left: title + tabs */}
          <div className="flex-1 min-w-0">
            {/* Property headline */}
            <div className="mb-5">
              <div className="flex items-start justify-between gap-4 mb-2">
                <h1 className="text-2xl font-bold leading-tight">{title}</h1>
                {dealLabel && (
                  <span className="shrink-0 bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-full">
                    {es ? dealLabel.es : dealLabel.en}
                  </span>
                )}
              </div>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0" />
                {property.address}
              </p>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="description">
              <TabsList className="mb-6">
                <TabsTrigger value="description">
                  {es ? "Descripción" : "Description"}
                </TabsTrigger>
                <TabsTrigger value="details">
                  {es ? "Detalles" : "Details"}
                </TabsTrigger>
                <TabsTrigger value="location">
                  {es ? "Ubicación" : "Location"}
                </TabsTrigger>
                {videos.length > 0 && (
                  <TabsTrigger value="videos">Videos</TabsTrigger>
                )}
              </TabsList>

              {/* Description tab */}
              <TabsContent value="description" className="space-y-6">
                <p className="text-foreground/80 leading-relaxed whitespace-pre-line">
                  {description}
                </p>

                {/* Features checklist */}
                {FEATURE_LIST.some((f) => property[f.key as keyof typeof property]) && (
                  <div>
                    <h3 className="font-semibold mb-3">
                      {es ? "Características" : "Features"}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {FEATURE_LIST.filter((f) => property[f.key as keyof typeof property]).map((f) => (
                        <div
                          key={f.key}
                          className="flex items-center gap-2 text-sm text-foreground/80"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                          {es ? f.es : f.en}
                        </div>
                      ))}
                      {property.elevators && property.elevators > 0 && (
                        <div className="flex items-center gap-2 text-sm text-foreground/80">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                          {es ? "Ascensor" : "Elevator"}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* Details tab */}
              <TabsContent value="details">
                <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                  {[
                    { label: es ? "Área total" : "Total area", value: property.totalArea ? `${property.totalArea} m²` : null },
                    { label: es ? "Área cubierta" : "Covered area", value: property.coveredArea ? `${property.coveredArea} m²` : null },
                    { label: es ? "Dormitorios" : "Bedrooms", value: property.bedrooms },
                    { label: es ? "Baños" : "Bathrooms", value: property.bathrooms },
                    { label: es ? "Estacionamientos" : "Parking", value: property.parkingSpaces },
                    { label: es ? "Año de construcción" : "Year built", value: property.yearBuilt },
                    {
                      label: es ? "Amoblado" : "Furnished",
                      value: property.furnished != null
                        ? (property.furnished ? (es ? "Sí" : "Yes") : (es ? "No" : "No"))
                        : null,
                    },
                    {
                      label: es ? "Mascotas" : "Pets",
                      value: property.petsAllowed != null
                        ? (property.petsAllowed ? (es ? "Permitidas" : "Allowed") : (es ? "No permitidas" : "Not allowed"))
                        : null,
                    },
                    { label: es ? "Fee mantenimiento" : "Maintenance fee", value: property.maintenanceFee ? `$${property.maintenanceFee}` : null },
                    { label: es ? "Publicado" : "Published", value: formatDate(property.createdAt) },
                    {
                      label: es ? "Disponible desde" : "Available from",
                      value: property.availableFrom ? formatDate(property.availableFrom) : null,
                    },
                  ]
                    .filter((row) => row.value != null)
                    .map((row) => (
                      <div key={row.label} className="border-b border-border pb-3">
                        <p className="text-xs text-muted-foreground mb-0.5">{row.label}</p>
                        <p className="text-sm font-medium">{row.value}</p>
                      </div>
                    ))}
                </div>
              </TabsContent>

              {/* Location tab */}
              <TabsContent value="location">
                {property.latitude && property.longitude ? (
                  <div ref={mapContainer} className="h-80 rounded-xl overflow-hidden" />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {es ? "Ubicación no disponible" : "Location not available"}
                  </p>
                )}
              </TabsContent>

              {/* Videos tab */}
              {videos.length > 0 && (
                <TabsContent value="videos" className="space-y-4">
                  {videos.map((m) => {
                    let embedUrl = m.url;
                    const isYoutube = m.url.includes("youtube.com") || m.url.includes("youtu.be");
                    const isVimeo = m.url.includes("vimeo.com");
                    const isTiktok = m.url.includes("tiktok.com");
                    if (isYoutube) {
                      const match = m.url.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
                      if (match) embedUrl = `https://www.youtube.com/embed/${match[1]}`;
                    } else if (isVimeo) {
                      const match = m.url.match(/vimeo\.com\/(\d+)/);
                      if (match) embedUrl = `https://player.vimeo.com/video/${match[1]}`;
                    }
                    return (
                      <div key={m.id} className="aspect-video rounded-xl overflow-hidden bg-muted">
                        {isTiktok ? (
                          <a
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center h-full text-sm text-primary underline"
                          >
                            {es ? "Ver en TikTok" : "Watch on TikTok"}
                          </a>
                        ) : (
                          <iframe
                            src={embedUrl}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        )}
                      </div>
                    );
                  })}
                </TabsContent>
              )}
            </Tabs>
          </div>

          {/* ── Sticky Sidebar ──────────────────────────────────────────── */}
          <div className="hidden lg:block w-80 shrink-0 sticky top-24">
            <div className="border border-border rounded-xl p-5 space-y-4 bg-card">
              {/* Price */}
              <div>
                <p className="text-3xl font-bold">
                  {formatPrice(property.priceUS, property.priceBS)}
                </p>
                {property.priceUS && property.priceBS && (
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Bs. {property.priceBS.toLocaleString()}
                  </p>
                )}
                {dealLabel && (
                  <span className="inline-block mt-2 text-xs font-semibold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full">
                    {es ? dealLabel.es : dealLabel.en}
                  </span>
                )}
              </div>

              {/* Meta */}
              {metaParts.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {metaParts.join(" · ")}
                </p>
              )}

              <Separator />

              {/* Contact actions */}
              <div className="space-y-2">
                {property.phoneNumber && (
                  <a href={`tel:${property.phoneNumber}`} className="block">
                    <Button className="w-full" size="sm">
                      <Phone className="h-4 w-4 mr-2" />
                      {property.phoneNumber}
                    </Button>
                  </a>
                )}
                <div className="w-full">
                  <MessageButton
                    receiverId={property.user?.id || ""}
                    receiverName={
                      property.user?.profile?.firstName ||
                      property.user?.email?.split("@")[0] ||
                      "User"
                    }
                    propertyId={property.id}
                    locale={locale}
                    variant="outline"
                    size="sm"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleDownloadFlyer}
                  disabled={generatingFlyer}
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  {es ? "Descargar volante PDF" : "Download PDF flyer"}
                </Button>
              </div>

              <Separator />

              {/* Save + Share */}
              <div className="flex gap-2">
                <div className="flex-1">
                  <FavoriteButton propertyId={property.id} locale={locale} />
                </div>
                <Button variant="outline" className="flex-1" size="sm">
                  <Share2 className="h-4 w-4 mr-1.5" />
                  {es ? "Compartir" : "Share"}
                </Button>
              </div>

              {/* Owner actions */}
              {isOwner && (
                <>
                  <Separator />
                  <div className="flex gap-2">
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        router.push(
                          `${es ? "" : `/${locale}`}/properties/${property.id}/edit`
                        )
                      }
                    >
                      {es ? "Editar" : "Edit"}
                    </Button>
                    <DeletePropertyDialog
                      propertyId={property.id}
                      propertyTitle={property.title}
                      locale={locale}
                    />
                  </div>
                </>
              )}

              <Separator />

              {/* Listing meta */}
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>ID</span>
                  <span className="font-mono">{property.id.slice(0, 8)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{es ? "Estado" : "Status"}</span>
                  <Badge variant="outline" className="text-xs h-5">
                    {property.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>{es ? "Publicado" : "Published"}</span>
                  <span>{formatDate(property.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile sticky price bar */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-lg leading-tight">
              {formatPrice(property.priceUS, property.priceBS)}
            </p>
            {metaParts.length > 0 && (
              <p className="text-xs text-muted-foreground">{metaParts.join(" · ")}</p>
            )}
          </div>
          <MessageButton
            receiverId={property.user?.id || ""}
            receiverName={
              property.user?.profile?.firstName ||
              property.user?.email?.split("@")[0] ||
              "User"
            }
            propertyId={property.id}
            locale={locale}
            size="sm"
          />
        </div>

        {/* Similar properties */}
        {similarProperties.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xl font-bold mb-5">
              {es ? "Propiedades similares" : "Similar properties"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similarProperties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox */}
      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        slides={slides}
        index={lightboxIndex}
        plugins={[Zoom, Fullscreen]}
        zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
        controller={{ closeOnBackdropClick: true }}
      />
    </div>
  );
}
