import Link from "next/link";
import { useParams } from "next/navigation";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "./favorite-button";

interface PropertyCardProps {
  property: {
    id: string;
    title: string;
    slug?: string | null;
    slugEn?: string | null;
    description?: string | null;
    priceUS?: number | null;
    priceBS?: number | null;
    address: string;
    bedrooms?: number | null;
    bathrooms?: number | null;
    totalArea?: number | null;
    status: string;
    priority: string;
    propertyTypeId: number;
    dealTypeId: number;
    media?: Array<{
      id: string;
      url: string;
      type: string;
      order: number;
    }> | null;
  };
  compact?: boolean;
  onFavoriteChange?: () => void;
}

const DEAL_TYPE_LABELS: Record<number, { es: string; en: string }> = {
  1: { es: "Venta",       en: "Sale"        },
  2: { es: "Alquiler",    en: "Rent"        },
  3: { es: "Anticrético", en: "Anticretico" },
};

export function PropertyCard({
  property,
  compact = false,
  onFavoriteChange,
}: PropertyCardProps) {
  const params = useParams();
  const locale = params.locale as string;

  const getPropertyUrl = () => {
    const slug = locale === "en" ? property.slugEn : property.slug;
    if (slug) {
      return locale === "es" ? `/inmuebles/${slug}` : `/en/inmuebles/${slug}`;
    }
    return locale === "es"
      ? `/properties/${property.id}`
      : `/en/properties/${property.id}`;
  };

  const coverImage =
    property.media?.find((m) => m.order === 0) || property.media?.[0];

  const dealLabel = DEAL_TYPE_LABELS[property.dealTypeId];
  const isFeatured =
    property.priority === "HIGHEST" || property.priority === "HIGH";

  // Price display: USD primary, Bs secondary
  const primaryPrice = property.priceUS
    ? `$${property.priceUS.toLocaleString()}`
    : property.priceBS
    ? `Bs. ${property.priceBS.toLocaleString()}`
    : null;

  const secondaryPrice =
    property.priceUS && property.priceBS
      ? `Bs. ${property.priceBS.toLocaleString()}`
      : null;

  // Meta line: 3 dorm · 2 baños · 120 m²
  const metaParts: string[] = [];
  if (property.bedrooms) {
    metaParts.push(
      locale === "es"
        ? `${property.bedrooms} dorm.`
        : `${property.bedrooms} bd`
    );
  }
  if (property.bathrooms) {
    metaParts.push(
      locale === "es"
        ? `${property.bathrooms} baños`
        : `${property.bathrooms} ba`
    );
  }
  if (property.totalArea) {
    metaParts.push(`${property.totalArea} m²`);
  }
  const metaLine = metaParts.join(" · ");

  return (
    <Link href={getPropertyUrl()} className="group block">
      <div
        className={cn(
          "rounded-xl overflow-hidden border border-border bg-card transition-shadow hover:shadow-md",
          compact && "rounded-lg"
        )}
      >
        {/* Photo */}
        <div
          className={cn(
            "relative bg-muted overflow-hidden",
            compact ? "h-32" : "aspect-[4/3]"
          )}
        >
          {coverImage ? (
            <Image
              src={coverImage.url}
              alt={property.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes={compact ? "200px" : "(max-width: 640px) 100vw, 400px"}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-muted">
              <Image
                src="/images/property-no-photo.svg"
                alt=""
                width={64}
                height={64}
                className="opacity-30"
              />
            </div>
          )}

          {/* Deal type badge — top left */}
          {dealLabel && !compact && (
            <span className="absolute top-2.5 left-2.5 z-10 bg-primary text-primary-foreground text-xs font-semibold px-2.5 py-1 rounded-full">
              {locale === "es" ? dealLabel.es : dealLabel.en}
            </span>
          )}

          {/* Featured ribbon — bottom left */}
          {isFeatured && !compact && (
            <span className="absolute bottom-2.5 left-2.5 z-10 bg-accent text-accent-foreground text-xs font-semibold px-2.5 py-1 rounded-full">
              {locale === "es" ? "Destacado" : "Featured"}
            </span>
          )}

          {/* Favorite — top right */}
          {!compact && (
            <div className="absolute top-2 right-2 z-10">
              <FavoriteButton
                propertyId={property.id}
                locale={locale}
                variant="icon"
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className={cn("p-3", compact ? "p-2" : "p-3.5")}>
          {/* Price */}
          {primaryPrice ? (
            <div className="mb-1">
              <span
                className={cn(
                  "font-bold text-foreground",
                  compact ? "text-base" : "text-xl"
                )}
              >
                {primaryPrice}
              </span>
              {secondaryPrice && (
                <span className="ml-1.5 text-sm text-muted-foreground font-normal">
                  / {secondaryPrice}
                </span>
              )}
            </div>
          ) : (
            <p
              className={cn(
                "mb-1 text-muted-foreground italic",
                compact ? "text-xs" : "text-sm"
              )}
            >
              {locale === "es" ? "Precio a consultar" : "Price on request"}
            </p>
          )}

          {/* Meta: beds · baths · m² */}
          {metaLine && (
            <p
              className={cn(
                "text-muted-foreground mb-1",
                compact ? "text-xs" : "text-sm"
              )}
            >
              {metaLine}
            </p>
          )}

          {/* Address */}
          <p
            className={cn(
              "text-muted-foreground truncate",
              compact ? "text-xs" : "text-sm"
            )}
          >
            {property.address}
          </p>
        </div>
      </div>
    </Link>
  );
}
