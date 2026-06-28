"use client";

import { useParams, useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  Bed,
  Bath,
  Maximize,
  MapPin,
  Calendar,
  Home,
  DollarSign,
  Phone,
  Mail,
  ArrowLeft,
  Share2,
  Heart,
  FileDown,
} from "lucide-react";
import {
  usePropertyBySlugQuery,
  useSearchPropertiesQuery,
  useGeneratePropertyFlyerMutation,
} from "@/lib/graphql/generated";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PropertyCard } from "@/components/properties/property-card";
import { FavoriteButton } from "@/components/properties/favorite-button";
import { MessageButton } from "@/components/messaging/message-button";
import { PropertyImageGallery } from "@/components/properties/property-image-gallery";
import { useAuthStore } from "@/store/auth";
import { DeletePropertyDialog } from "@/components/properties/delete-property-dialog";
import { useToast } from "@/hooks/use-toast";

// Set Mapbox token
mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

export default function PropertySlugPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const locale = (params.locale as string) || "es";
  const slug = params.slug as string;
  const t = useTranslations("properties");
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const { user } = useAuthStore();
  const { toast } = useToast();

  const { data, loading, error } = usePropertyBySlugQuery({
    variables: { slug, locale },
  });

  const [generateFlyer, { loading: generatingFlyer }] =
    useGeneratePropertyFlyerMutation();

  const handleDownloadFlyer = async () => {
    if (!data?.propertyBySlug) return;

    if (!user) {
      const loginPath = locale === "es" ? "/login" : `/${locale}/login`;
      router.push(`${loginPath}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    try {
      const result = await generateFlyer({
        variables: { propertyId: data.propertyBySlug.id },
      });

      const flyerUrl = result.data?.generatePropertyFlyer;
      const gqlError = (result as any).errors?.[0]?.message;

      if (flyerUrl) {
        window.open(flyerUrl, "_blank");
        toast({
          title: locale === "es" ? "Volante generado" : "Flyer generated",
          description:
            locale === "es"
              ? "El volante PDF se ha generado exitosamente"
              : "PDF flyer generated successfully",
        });
      } else {
        toast({
          title: locale === "es" ? "Error" : "Error",
          description:
            gqlError ||
            (locale === "es"
              ? "No se pudo generar el volante"
              : "Could not generate flyer"),
          variant: "destructive",
        });
      }
    } catch (err: any) {
      const errorMessage = err?.message || err?.graphQLErrors?.[0]?.message;
      toast({
        title: locale === "es" ? "Error" : "Error",
        description:
          errorMessage ||
          (locale === "es"
            ? "No se pudo generar el volante"
            : "Could not generate flyer"),
        variant: "destructive",
      });
    }
  };

  // Fetch similar properties (same city, excluding current property)
  const { data: similarData } = useSearchPropertiesQuery({
    variables: {
      filters: {
        cityId: data?.propertyBySlug?.cityId,
      },
      page: 1,
      limit: 4,
    },
    skip: !data?.propertyBySlug?.cityId,
  });

  const getLocalePath = (path: string) => {
    return locale === "es" ? path : `/${locale}${path}`;
  };

  // Initialize map
  useEffect(() => {
    if (!data?.propertyBySlug || !mapContainer.current || map.current) return;

    const property = data.propertyBySlug;
    if (!property.latitude || !property.longitude) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [property.longitude, property.latitude],
      zoom: 14,
    });

    // Add marker
    new mapboxgl.Marker({ color: "#3b82f6" })
      .setLngLat([property.longitude, property.latitude])
      .addTo(map.current);

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

    return () => {
      map.current?.remove();
    };
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">
          {locale === "es" ? "Cargando..." : "Loading..."}
        </div>
      </div>
    );
  }

  if (error || !data?.propertyBySlug) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">
            {locale === "es" ? "Propiedad no encontrada" : "Property not found"}
          </p>
          <Button onClick={() => router.push(getLocalePath("/properties"))}>
            {locale === "es" ? "Volver a Propiedades" : "Back to Properties"}
          </Button>
        </div>
      </div>
    );
  }

  const property = data.propertyBySlug;
  const title = locale === "es" ? property.title : property.titleEn;
  const description =
    locale === "es" ? property.description : property.descriptionEn;

  // Check if current user owns this property
  const isOwner = user?.id === property.userId;

  const formatPrice = (priceUS?: number | null, priceBS?: number | null) => {
    if (priceUS) {
      return `$${priceUS.toLocaleString()}`;
    }
    if (priceBS) {
      return `Bs ${priceBS.toLocaleString()}`;
    }
    return locale === "es" ? "Precio a consultar" : "Price on request";
  };

  const formatDate = (dateString?: any) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString(
      locale === "es" ? "es-BO" : "en-US"
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800 py-8 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => router.push(getLocalePath("/properties"))}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {locale === "es" ? "Volver" : "Back"}
        </Button>

        {/* Image Gallery */}
        <div className="relative">
          <PropertyImageGallery
            images={(property.media || []).filter((m: any) => m.type === "IMAGE")}
            title={title}
          />
          {(property.priority === "HIGHEST" ||
            property.priority === "HIGH") && (
            <Badge className="absolute top-4 right-4 bg-yellow-500 z-10">
              {locale === "es" ? "Destacado" : "Featured"}
            </Badge>
          )}
        </div>

        {/* Video Section */}
        {(property.media || []).some((m: any) => m.type === "VIDEO") && (
          <div className="mt-4 space-y-3">
            <h3 className="text-lg font-semibold">
              {locale === "es" ? "Videos" : "Videos"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(property.media || [])
                .filter((m: any) => m.type === "VIDEO")
                .map((m: any) => {
                  let embedUrl = m.url;
                  if (m.source === "youtube") {
                    const match = m.url.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
                    if (match) embedUrl = `https://www.youtube.com/embed/${match[1]}`;
                  } else if (m.source === "vimeo") {
                    const match = m.url.match(/vimeo\.com\/(\d+)/);
                    if (match) embedUrl = `https://player.vimeo.com/video/${match[1]}`;
                  }
                  return (
                    <div key={m.id} className="aspect-video rounded-lg overflow-hidden bg-gray-100">
                      {m.source === "tiktok" ? (
                        <a href={m.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center h-full text-sm text-primary underline">
                          {locale === "es" ? "Ver en TikTok" : "Watch on TikTok"}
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
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title and Price */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-3xl mb-2">{title}</CardTitle>
                    <CardDescription className="flex items-center text-base">
                      <MapPin className="h-4 w-4 mr-1" />
                      {property.address}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-primary">
                      {formatPrice(property.priceUS, property.priceBS)}
                    </p>
                    <Badge variant="outline" className="mt-2">
                      {property.dealTypeId === 1
                        ? locale === "es"
                          ? "Venta"
                          : "Sale"
                        : locale === "es"
                        ? "Alquiler"
                        : "Rent"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-6 text-lg">
                  {property.bedrooms && (
                    <div className="flex items-center gap-2">
                      <Bed className="h-5 w-5 text-muted-foreground" />
                      <span>
                        {property.bedrooms} {locale === "es" ? "hab" : "bed"}
                      </span>
                    </div>
                  )}
                  {property.bathrooms && (
                    <div className="flex items-center gap-2">
                      <Bath className="h-5 w-5 text-muted-foreground" />
                      <span>
                        {property.bathrooms}{" "}
                        {locale === "es" ? "baños" : "bath"}
                      </span>
                    </div>
                  )}
                  {property.totalArea && (
                    <div className="flex items-center gap-2">
                      <Maximize className="h-5 w-5 text-muted-foreground" />
                      <span>{property.totalArea}m²</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {locale === "es" ? "Descripción" : "Description"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-line">
                  {description}
                </p>
              </CardContent>
            </Card>

            {/* Property Details */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {locale === "es" ? "Detalles" : "Details"}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                {property.yearBuilt && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {locale === "es" ? "Año de construcción" : "Year built"}
                    </p>
                    <p className="font-medium">{property.yearBuilt}</p>
                  </div>
                )}
                {property.coveredArea && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {locale === "es" ? "Área cubierta" : "Covered area"}
                    </p>
                    <p className="font-medium">{property.coveredArea}m²</p>
                  </div>
                )}
                {property.parkingSpaces !== null && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {locale === "es" ? "Estacionamientos" : "Parking"}
                    </p>
                    <p className="font-medium">{property.parkingSpaces}</p>
                  </div>
                )}
                {property.furnished !== null && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {locale === "es" ? "Amoblado" : "Furnished"}
                    </p>
                    <p className="font-medium">
                      {property.furnished
                        ? locale === "es"
                          ? "Sí"
                          : "Yes"
                        : locale === "es"
                        ? "No"
                        : "No"}
                    </p>
                  </div>
                )}
                {property.petsAllowed !== null && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {locale === "es" ? "Mascotas" : "Pets"}
                    </p>
                    <p className="font-medium">
                      {property.petsAllowed
                        ? locale === "es"
                          ? "Permitidas"
                          : "Allowed"
                        : locale === "es"
                        ? "No permitidas"
                        : "Not allowed"}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">
                    {locale === "es" ? "Publicado" : "Published"}
                  </p>
                  <p className="font-medium">
                    {formatDate(property.createdAt)}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Features */}
            {(property.pool ||
              property.balcony ||
              property.terrace ||
              property.security) && (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {locale === "es" ? "Características" : "Features"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {property.pool && (
                      <Badge variant="secondary">
                        🏊 {locale === "es" ? "Piscina" : "Pool"}
                      </Badge>
                    )}
                    {property.balcony && (
                      <Badge variant="secondary">
                        🏠 {locale === "es" ? "Balcón" : "Balcony"}
                      </Badge>
                    )}
                    {property.terrace && (
                      <Badge variant="secondary">
                        🌿 {locale === "es" ? "Terraza" : "Terrace"}
                      </Badge>
                    )}
                    {property.security && (
                      <Badge variant="secondary">
                        🔒 {locale === "es" ? "Seguridad" : "Security"}
                      </Badge>
                    )}
                    {property.storage && (
                      <Badge variant="secondary">
                        📦 {locale === "es" ? "Depósito" : "Storage"}
                      </Badge>
                    )}
                    {property.elevators && property.elevators > 0 && (
                      <Badge variant="secondary">
                        🛗 {locale === "es" ? "Ascensor" : "Elevator"}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Card */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {locale === "es" ? "Contactar" : "Contact"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {property.phoneNumber && (
                  <Button
                    className="w-full bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 dark:bg-green-950 dark:hover:bg-green-900 dark:text-green-300 dark:border-green-800"
                    size="lg"
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    {locale === "es" ? "Llamar" : "Call"}
                  </Button>
                )}
                <MessageButton
                  receiverId={property.user?.id || ""}
                  receiverName={
                    property.user?.profile?.firstName ||
                    property.user?.email.split("@")[0] ||
                    "User"
                  }
                  propertyId={property.id}
                  locale={locale}
                  variant="outline"
                  size="lg"
                />
                <Button
                  className="w-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 dark:bg-red-950 dark:hover:bg-red-900 dark:text-red-300 dark:border-red-800"
                  size="lg"
                  onClick={handleDownloadFlyer}
                  disabled={generatingFlyer}
                >
                  <FileDown className="h-4 w-4 mr-2" />
                  {locale === "es" ? "Descargar Volante PDF" : "Download PDF Flyer"}
                </Button>
                {isOwner && (
                  <div className="flex gap-2">
                    <Button
                      variant="default"
                      className="flex-1"
                      size="lg"
                      onClick={() =>
                        router.push(
                          `/${
                            locale === "es" ? "" : locale + "/"
                          }properties/${property.id}/edit`
                        )
                      }
                    >
                      {locale === "es" ? "Editar" : "Edit"}
                    </Button>
                    <DeletePropertyDialog
                      propertyId={property.id}
                      propertyTitle={property.title}
                      locale={locale}
                    />
                  </div>
                )}
                <Separator />
                <div className="flex gap-2">
                  <FavoriteButton
                    propertyId={property.id}
                    locale={locale}
                    variant="default"
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    className="flex-1"
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    {locale === "es" ? "Compartir" : "Share"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Property Info */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {locale === "es" ? "Información" : "Information"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ID:</span>
                  <span className="font-mono">{property.id.slice(0, 8)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {locale === "es" ? "Estado" : "Status"}:
                  </span>
                  <Badge variant="outline">{property.status}</Badge>
                </div>
                {property.availableFrom && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {locale === "es" ? "Disponible desde" : "Available from"}:
                    </span>
                    <span>{formatDate(property.availableFrom)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Map Section */}
        {property.latitude && property.longitude && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>
                {locale === "es" ? "Ubicación" : "Location"}
              </CardTitle>
              <CardDescription>{property.address}</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                ref={mapContainer}
                className="h-96 rounded-lg overflow-hidden"
              />
            </CardContent>
          </Card>
        )}

        {/* Similar Properties */}
        {similarData?.searchProperties?.data &&
          similarData.searchProperties.data.length > 0 && (
            <div className="mt-8">
              <h2 className="text-2xl font-bold mb-6">
                {locale === "es"
                  ? "Propiedades similares"
                  : "Similar properties"}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {similarData.searchProperties.data
                  .filter((p) => p.id !== property.id)
                  .slice(0, 4)
                  .map((similarProperty) => (
                    <PropertyCard
                      key={similarProperty.id}
                      property={similarProperty}
                    />
                  ))}
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
