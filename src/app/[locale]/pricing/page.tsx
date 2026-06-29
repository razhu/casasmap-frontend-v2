"use client";

import { useParams, useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/store/auth";
import { useToast } from "@/hooks/use-toast";
import { useStartFreeTrialMutation, useCurrentSubscriptionQuery } from "@/lib/graphql/generated";
import { Loader2 } from "lucide-react";
import { useState } from "react";

const PLANS = [
  {
    key: "FREE",
    nameEs: "Gratis",
    nameEn: "Free",
    price: 0,
    currency: "BOB",
    descriptionEs: "Para empezar",
    descriptionEn: "To get started",
    features: [
      { es: "Hasta 3 propiedades", en: "Up to 3 properties" },
      { es: "10 favoritos", en: "10 favorites" },
      { es: "3 búsquedas guardadas", en: "3 saved searches" },
      { es: "Mensajes de texto", en: "Text messages" },
    ],
  },
  {
    key: "BASIC",
    nameEs: "Básico",
    nameEn: "Basic",
    price: 100,
    currency: "BOB",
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
    currency: "BOB",
    descriptionEs: "Para agentes",
    descriptionEn: "For agents",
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
    currency: "BOB",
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
    try {
      await startFreeTrial({ variables: { durationDays: 30 } });
      toast({
        title: locale === "es" ? "¡Prueba iniciada!" : "Trial started!",
        description: locale === "es"
          ? "Tienes 30 días de Premium gratis."
          : "You have 30 days of Premium for free.",
      });
      router.push(getLocalePath("/dashboard/billing"));
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.message || (locale === "es" ? "No se pudo iniciar la prueba." : "Could not start trial."),
        variant: "destructive",
      });
    } finally {
      setTrialLoading(false);
    }
  };

  const handleSelect = (planKey: string) => {
    if (!user) {
      router.push(`${getLocalePath("/login")}?returnUrl=${encodeURIComponent(getLocalePath("/pricing"))}`);
      return;
    }
    router.push(getLocalePath(`/checkout?plan=${planKey}`));
  };

  return (
    <div className="container mx-auto py-12 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">
          {locale === "es" ? "Planes y Precios" : "Plans & Pricing"}
        </h1>
        <p className="text-xl text-muted-foreground">
          {locale === "es"
            ? "Elige el plan perfecto para tu negocio"
            : "Choose the perfect plan for your business"}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.key;
          return (
            <Card
              key={plan.key}
              className={`relative flex flex-col ${plan.popular ? "border-primary shadow-lg" : ""}`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap">
                  {locale === "es" ? "Más popular" : "Most popular"}
                </Badge>
              )}
              <CardHeader>
                <CardTitle className="text-xl">
                  {locale === "es" ? plan.nameEs : plan.nameEn}
                </CardTitle>
                <CardDescription>
                  {locale === "es" ? plan.descriptionEs : plan.descriptionEn}
                </CardDescription>
                <div className="mt-3">
                  {plan.price === 0 ? (
                    <span className="text-3xl font-bold">{locale === "es" ? "Gratis" : "Free"}</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">{plan.price}</span>
                      <span className="text-muted-foreground ml-1">
                        {plan.currency}/{locale === "es" ? "mes" : "month"}
                      </span>
                    </>
                  )}
                </div>
              </CardHeader>

              <CardContent className="flex-1">
                <ul className="space-y-2">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                      {locale === "es" ? f.es : f.en}
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter className="flex flex-col gap-2">
                {plan.key === "FREE" ? (
                  <>
                    {isCurrent ? (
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
                        {trialLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        {locale === "es" ? "Prueba gratis 30 días" : "30-day free trial"}
                      </Button>
                    )}
                  </>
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

      <div className="mt-10 text-center space-y-1 text-sm text-muted-foreground">
        <p>{locale === "es" ? "Precios en bolivianos (BOB). Puedes cancelar en cualquier momento." : "Prices in bolivianos (BOB). Cancel anytime."}</p>
        <p>
          {locale === "es" ? "¿Ya tienes un pago pendiente?" : "Already have a pending payment?"}{" "}
          <button className="text-primary hover:underline" onClick={() => router.push(getLocalePath("/dashboard/billing"))}>
            {locale === "es" ? "Ver estado del pago" : "View payment status"}
          </button>
        </p>
      </div>
    </div>
  );
}
