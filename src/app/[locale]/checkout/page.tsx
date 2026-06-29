"use client";

import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { useCreatePaymentMutation, useUploadReceiptMutation, PaymentMethod } from "@/lib/graphql/generated";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { CldUploadWidget } from "next-cloudinary";
import { CheckCircle2, Upload, Loader2, ArrowLeft, Building2, CreditCard } from "lucide-react";

const PLANS: Record<string, { nameEs: string; nameEn: string; price: number; currency: string; descriptionEs: string; descriptionEn: string }> = {
  BASIC: { nameEs: "Básico", nameEn: "Basic", price: 100, currency: "BOB", descriptionEs: "Para particulares", descriptionEn: "For individuals" },
  PREMIUM: { nameEs: "Premium", nameEn: "Premium", price: 200, currency: "BOB", descriptionEs: "Para agentes", descriptionEn: "For agents" },
  PREMIUM_PLUS: { nameEs: "Premium Plus", nameEn: "Premium Plus", price: 350, currency: "BOB", descriptionEs: "Para inmobiliarias", descriptionEn: "For agencies" },
};

type Step = "confirm" | "instructions" | "receipt" | "done";

export default function CheckoutPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = (params.locale as string) || "es";
  const { toast } = useToast();

  const planKey = (searchParams.get("plan") || "").toUpperCase();
  const plan = PLANS[planKey];

  const [step, setStep] = useState<Step>("confirm");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [instructions, setInstructions] = useState<string | null>(null);
  const [receiptUploaded, setReceiptUploaded] = useState(false);

  const [createPayment, { loading: creating }] = useCreatePaymentMutation();
  const [uploadReceipt, { loading: uploading }] = useUploadReceiptMutation();

  const getLocalePath = (path: string) => locale === "es" ? path : `/${locale}${path}`;

  if (!plan) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto py-16 text-center">
          <p className="text-muted-foreground">
            {locale === "es" ? "Plan no encontrado." : "Plan not found."}
          </p>
          <Button className="mt-4" onClick={() => router.push(getLocalePath("/pricing"))}>
            {locale === "es" ? "Ver planes" : "View plans"}
          </Button>
        </div>
      </ProtectedRoute>
    );
  }

  const handleCreatePayment = async () => {
    try {
      const result = await createPayment({
        variables: { input: { plan: planKey, method: PaymentMethod.ManualTransfer } },
      });
      const data = result.data?.createPayment;
      if (data?.success && data.paymentId) {
        setPaymentId(data.paymentId);
        setInstructions(data.instructions || null);
        setStep("instructions");
      } else {
        toast({
          title: locale === "es" ? "Error" : "Error",
          description: data?.message || (locale === "es" ? "No se pudo iniciar el pago." : "Could not start payment."),
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: locale === "es" ? "Error" : "Error",
        description: locale === "es" ? "Error de conexión." : "Connection error.",
        variant: "destructive",
      });
    }
  };

  const handleReceiptUploaded = async (url: string) => {
    if (!paymentId) return;
    try {
      await uploadReceipt({ variables: { input: { paymentId, receiptUrl: url } } });
      setReceiptUploaded(true);
      setStep("done");
      toast({
        title: locale === "es" ? "Comprobante enviado" : "Receipt submitted",
        description: locale === "es"
          ? "Tu pago está siendo revisado. Te notificaremos cuando sea aprobado."
          : "Your payment is under review. We'll notify you when it's approved.",
      });
    } catch {
      toast({
        title: locale === "es" ? "Error" : "Error",
        description: locale === "es" ? "No se pudo subir el comprobante." : "Could not upload receipt.",
        variant: "destructive",
      });
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800 py-12 px-4">
        <div className="container mx-auto max-w-lg">
          <Button
            variant="ghost"
            className="mb-6"
            onClick={() => router.push(getLocalePath("/pricing"))}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {locale === "es" ? "Volver a Planes" : "Back to Plans"}
          </Button>

          {/* Plan Summary */}
          <Card className="mb-6">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>{locale === "es" ? plan.nameEs : plan.nameEn}</CardTitle>
                <Badge variant="secondary">{planKey}</Badge>
              </div>
              <CardDescription>{locale === "es" ? plan.descriptionEs : plan.descriptionEn}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold">{plan.price}</span>
                <span className="text-muted-foreground">{plan.currency}/{locale === "es" ? "mes" : "month"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Step: Confirm */}
          {step === "confirm" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  {locale === "es" ? "Método de pago" : "Payment method"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/40">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">{locale === "es" ? "Transferencia bancaria" : "Bank transfer"}</p>
                    <p className="text-xs text-muted-foreground">{locale === "es" ? "Pago manual — requiere comprobante" : "Manual payment — receipt required"}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{locale === "es" ? "Total a pagar" : "Total"}</span>
                  <span className="font-semibold">{plan.price} {plan.currency}</span>
                </div>
                <Button className="w-full" size="lg" onClick={handleCreatePayment} disabled={creating}>
                  {creating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {locale === "es" ? "Iniciar pago" : "Start payment"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Bank Instructions */}
          {step === "instructions" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  {locale === "es" ? "Instrucciones de pago" : "Payment instructions"}
                </CardTitle>
                <CardDescription>
                  {locale === "es"
                    ? "Realiza la transferencia con los datos a continuación y luego sube el comprobante."
                    : "Make the transfer using the details below, then upload your receipt."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {instructions && (
                  <pre className="bg-muted rounded-lg p-4 text-sm whitespace-pre-wrap font-mono">
                    {instructions}
                  </pre>
                )}
                <Separator />
                <Button className="w-full" size="lg" onClick={() => setStep("receipt")}>
                  <Upload className="h-4 w-4 mr-2" />
                  {locale === "es" ? "Subir comprobante" : "Upload receipt"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Upload Receipt */}
          {step === "receipt" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  {locale === "es" ? "Subir comprobante" : "Upload receipt"}
                </CardTitle>
                <CardDescription>
                  {locale === "es"
                    ? "Sube una foto o captura del comprobante de transferencia."
                    : "Upload a photo or screenshot of your transfer receipt."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <CldUploadWidget
                  uploadPreset="casasmap_uploads"
                  options={{
                    multiple: false,
                    folder: "casasmap/receipts",
                    resourceType: "image",
                    clientAllowedFormats: ["jpg", "jpeg", "png", "webp", "pdf"],
                    maxFileSize: 5000000,
                  }}
                  onSuccess={(result: any) => {
                    if (result.event === "success") {
                      handleReceiptUploaded(result.info.secure_url);
                    }
                  }}
                >
                  {({ open }) => (
                    <button
                      type="button"
                      onClick={() => open()}
                      disabled={uploading}
                      className="w-full border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer"
                    >
                      {uploading ? (
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                      ) : (
                        <>
                          <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                          <p className="font-medium">{locale === "es" ? "Haz clic para subir" : "Click to upload"}</p>
                          <p className="text-sm text-muted-foreground mt-1">JPG, PNG, PDF {locale === "es" ? "(máx. 5MB)" : "(max 5MB)"}</p>
                        </>
                      )}
                    </button>
                  )}
                </CldUploadWidget>
                <Button variant="ghost" className="w-full text-sm" onClick={() => setStep("instructions")}>
                  {locale === "es" ? "Ver instrucciones nuevamente" : "View instructions again"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step: Done */}
          {step === "done" && (
            <Card>
              <CardContent className="py-10 text-center space-y-4">
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
                <div>
                  <h2 className="text-xl font-semibold mb-2">
                    {locale === "es" ? "¡Comprobante enviado!" : "Receipt submitted!"}
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    {locale === "es"
                      ? "Nuestro equipo revisará tu pago en las próximas 24 horas."
                      : "Our team will review your payment within 24 hours."}
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-4">
                  <Button onClick={() => router.push(getLocalePath("/dashboard/billing"))}>
                    {locale === "es" ? "Ver estado del pago" : "View payment status"}
                  </Button>
                  <Button variant="ghost" onClick={() => router.push(getLocalePath("/"))}>
                    {locale === "es" ? "Ir al inicio" : "Go to home"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
