"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { useAuthStore } from "@/store/auth";
import { useToast } from "@/hooks/use-toast";
import { useStartFreeTrialMutation, useCurrentSubscriptionQuery } from "@/lib/graphql/generated";
import { Loader2 } from "lucide-react";

const ALL_PLANS = [
  {
    key: "FREE",
    nameEs: "Gratis",
    nameEn: "Free",
    price: 0,
    descriptionEs: "Para empezar",
    descriptionEn: "To get started",
    features: [
      { es: "Hasta 3 propiedades", en: "Up to 3 properties" },
      { es: "10 favoritos", en: "10 favorites" },
      { es: "3 búsquedas guardadas", en: "3 saved searches" },
      { es: "Mensajes básicos", en: "Basic messaging" },
    ],
  },
  {
    key: "BASIC",
    nameEs: "Básico",
    nameEn: "Basic",
    price: 100,
    descriptionEs: "Para particulares",
    descriptionEn: "For individuals",
    features: [
      { es: "Hasta 10 propiedades", en: "Up to 10 properties" },
      { es: "50 favoritos", en: "50 favorites" },
      { es: "10 búsquedas guardadas", en: "10 saved searches" },
      { es: "Mensajes con imágenes", en: "Messages with images" },
      { es: "Estadísticas básicas", en: "Basic analytics" },
    ],
  },
  {
    key: "PREMIUM",
    nameEs: "Premium",
    nameEn: "Premium",
    price: 200,
    descriptionEs: "Para agentes inmobiliarios",
    descriptionEn: "For real estate agents",
    popular: true,
    features: [
      { es: "Hasta 50 propiedades", en: "Up to 50 properties" },
      { es: "Favoritos ilimitados", en: "Unlimited favorites" },
      { es: "20 búsquedas guardadas", en: "20 saved searches" },
      { es: "Mensajes con imágenes", en: "Messages with images" },
      { es: "Estadísticas avanzadas", en: "Advanced analytics" },
      { es: "Soporte prioritario", en: "Priority support" },
    ],
  },
  {
    key: "PREMIUM_PLUS",
    nameEs: "Premium Plus",
    nameEn: "Premium Plus",
    price: 350,
    descriptionEs: "Para inmobiliarias",
    descriptionEn: "For agencies",
    features: [
      { es: "Propiedades ilimitadas", en: "Unlimited properties" },
      { es: "Todo de Premium", en: "Everything in Premium" },
      { es: "Reportes de mercado", en: "Market reports" },
      { es: "Acceso a API", en: "API access" },
      { es: "Marca personalizada", en: "Custom branding" },
      { es: "Soporte dedicado", en: "Dedicated support" },
    ],
  },
];

export default function PricingPage() {
  const params = useParams();
  const router = useRouter();
  const locale = (params.locale as string) || "es";
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [trialLoading, setTrialLoading] = useState(false);

  const { data: subData } = useCurrentSubscriptionQuery({ skip: !user });
  const currentPlan = subData?.currentSubscription?.plan ?? (user ? "FREE" : null);

  const [startFreeTrial] = useStartFreeTrialMutation();

  const getLocalePath = (path: string) => locale === "es" ? path : `/${locale}${path}`;

  const handleFreeTrial = async () => {
    if (!user) {
      router.push(`${getLocalePath("/login")}?returnUrl=${encodeURIComponent(getLocalePath("/pricing"))}`);
      return;
    }
    setTrialLoading(true);
    const result = await startFreeTrial({ variables: { durationDays: 30 } });
    setTrialLoading(false);
    if (result.error) {
      toast({
        title: "Error",
        description: result.error.message || (locale === "es" ? "No se pudo iniciar la prueba." : "Could not start trial."),
        variant: "destructive",
      });
      return;
    }
    toast({
      title: locale === "es" ? "¡Prueba iniciada!" : "Trial started!",
      description: locale === "es" ? "Tienes 30 días de Premium gratis." : "You have 30 days of Premium for free.",
    });
    router.push(getLocalePath("/dashboard/billing"));
  };

  const handleSelect = (planKey: string) => {
    if (planKey === "FREE") return;
    if (!user) {
      router.push(`${getLocalePath("/login")}?returnUrl=${encodeURIComponent(getLocalePath("/pricing"))}`);
      return;
    }
    router.push(getLocalePath(`/checkout?plan=${planKey}`));
  };

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold mb-2">
          {locale === "es" ? "Planes y Precios" : "Plans & Pricing"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {locale === "es"
            ? "Elige el plan perfecto para tu negocio inmobiliario"
            : "Choose the perfect plan for your real estate business"}
        </p>
      </div>

      {/* 4-column grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {ALL_PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.key;
          const isFree = plan.key === "FREE";
          return (
            <Card
              key={plan.key}
              className={`relative flex flex-col transition-shadow ${
                plan.popular
                  ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary"
                  : "hover:shadow-md"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 inset-x-0 flex justify-center">
                  <Badge className="bg-primary text-primary-foreground px-3 whitespace-nowrap">
                    {locale === "es" ? "Más popular" : "Most popular"}
                  </Badge>
                </div>
              )}

              <CardHeader className="pb-4 pt-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-base">
                      {locale === "es" ? plan.nameEs : plan.nameEn}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {locale === "es" ? plan.descriptionEs : plan.descriptionEn}
                    </p>
                  </div>
                  {isCurrent && (
                    <Badge variant="secondary" className="text-xs shrink-0">
                      {locale === "es" ? "Actual" : "Current"}
                    </Badge>
                  )}
                </div>
                <div className="mt-4">
                  {isFree ? (
                    <span className="text-3xl font-bold">{locale === "es" ? "Gratis" : "Free"}</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">{plan.price}</span>
                      <span className="text-muted-foreground text-sm ml-1">
                        BOB/{locale === "es" ? "mes" : "month"}
                      </span>
                    </>
                  )}
                </div>
              </CardHeader>

              <CardContent className="flex-1 pb-4">
                <ul className="space-y-2.5">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{locale === "es" ? f.es : f.en}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter className="pt-0">
                {isFree ? (
                  isCurrent ? (
                    <Button className="w-full" variant="outline" disabled>
                      {locale === "es" ? "Plan actual" : "Current plan"}
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      variant="outline"
                      onClick={handleFreeTrial}
                      disabled={trialLoading}
                    >
                      {trialLoading && <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />}
                      {locale === "es" ? "Prueba gratis 30 días" : "30-day free trial"}
                    </Button>
                  )
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.popular ? "default" : "outline"}
                    disabled={isCurrent}
                    onClick={() => !isCurrent && handleSelect(plan.key)}
                  >
                    {isCurrent
                      ? locale === "es" ? "Plan actual" : "Current plan"
                      : locale === "es" ? "Suscribirse" : "Subscribe"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Footer note */}
      <div className="mt-8 text-center space-y-1 text-xs text-muted-foreground">
        <p>
          {locale === "es"
            ? "Precios en bolivianos (BOB). Puedes cancelar en cualquier momento."
            : "Prices in bolivianos (BOB). Cancel anytime."}
        </p>
        <p>
          {locale === "es" ? "¿Ya tienes un pago pendiente?" : "Already have a pending payment?"}{" "}
          <button
            className="text-primary hover:underline"
            onClick={() => router.push(getLocalePath("/dashboard/billing"))}
          >
            {locale === "es" ? "Ver estado del pago" : "View payment status"}
          </button>
        </p>
      </div>
    </div>
  );
}
