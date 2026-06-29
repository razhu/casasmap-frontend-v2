"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  useCurrentSubscriptionQuery,
  useMyPaymentsQuery,
  useUploadReceiptMutation,
  useCancelSubscriptionMutation,
  PaymentStatus,
} from "@/lib/graphql/generated";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { CldUploadWidget } from "next-cloudinary";
import { Loader2, Upload, CreditCard, Calendar, CheckCircle2, XCircle, Clock, AlertCircle } from "lucide-react";

const PLAN_LABELS: Record<string, { es: string; en: string }> = {
  FREE: { es: "Gratis", en: "Free" },
  BASIC: { es: "Básico", en: "Basic" },
  PREMIUM: { es: "Premium", en: "Premium" },
  PREMIUM_PLUS: { es: "Premium Plus", en: "Premium Plus" },
};

function statusBadge(status: PaymentStatus, locale: string) {
  const map: Record<PaymentStatus, { label: string; labelEn: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    [PaymentStatus.Pending]: { label: "Pendiente", labelEn: "Pending", variant: "secondary" },
    [PaymentStatus.Completed]: { label: "Aprobado", labelEn: "Approved", variant: "default" },
    [PaymentStatus.Failed]: { label: "Fallido", labelEn: "Failed", variant: "destructive" },
    [PaymentStatus.Cancelled]: { label: "Cancelado", labelEn: "Cancelled", variant: "outline" },
    [PaymentStatus.Refunded]: { label: "Reembolsado", labelEn: "Refunded", variant: "outline" },
  };
  const entry = map[status];
  return <Badge variant={entry.variant}>{locale === "es" ? entry.label : entry.labelEn}</Badge>;
}

function StatusIcon({ status }: { status: PaymentStatus }) {
  if (status === PaymentStatus.Completed) return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  if (status === PaymentStatus.Pending) return <Clock className="h-4 w-4 text-yellow-500" />;
  if (status === PaymentStatus.Failed) return <XCircle className="h-4 w-4 text-red-500" />;
  return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
}

export default function BillingPage() {
  const params = useParams();
  const router = useRouter();
  const locale = (params.locale as string) || "es";
  const { toast } = useToast();

  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  const { data: subData, loading: subLoading, refetch: refetchSub } = useCurrentSubscriptionQuery();
  const { data: paymentsData, loading: paymentsLoading, refetch: refetchPayments } = useMyPaymentsQuery();
  const [uploadReceipt] = useUploadReceiptMutation();
  const [cancelSubscription, { loading: cancelling }] = useCancelSubscriptionMutation();

  const subscription = subData?.currentSubscription;
  const payments = paymentsData?.myPayments ?? [];

  const getLocalePath = (path: string) => locale === "es" ? path : `/${locale}${path}`;

  const daysRemaining = subscription
    ? Math.max(0, Math.ceil((new Date(subscription.endDate).getTime() - Date.now()) / 86_400_000))
    : 0;
  const totalDays = subscription
    ? Math.ceil((new Date(subscription.endDate).getTime() - new Date(subscription.startDate).getTime()) / 86_400_000)
    : 30;
  const progressPct = totalDays > 0 ? Math.round(((totalDays - daysRemaining) / totalDays) * 100) : 0;

  const handleReceiptUpload = async (paymentId: string, url: string) => {
    try {
      await uploadReceipt({ variables: { input: { paymentId, receiptUrl: url } } });
      toast({
        title: locale === "es" ? "Comprobante enviado" : "Receipt submitted",
        description: locale === "es" ? "Tu pago está en revisión." : "Your payment is under review.",
      });
      refetchPayments();
    } catch {
      toast({ title: "Error", description: locale === "es" ? "No se pudo subir el comprobante." : "Could not upload receipt.", variant: "destructive" });
    } finally {
      setUploadingFor(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription) return;
    try {
      await cancelSubscription({ variables: { id: subscription.id } });
      toast({ title: locale === "es" ? "Suscripción cancelada" : "Subscription cancelled" });
      refetchSub();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  return (
    <ProtectedRoute>
      <div className="container mx-auto py-8 px-4 max-w-3xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold">{locale === "es" ? "Suscripción y pagos" : "Subscription & billing"}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {locale === "es" ? "Gestiona tu plan y revisa el historial de pagos." : "Manage your plan and review payment history."}
          </p>
        </div>

        {/* Current Subscription */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              {locale === "es" ? "Plan actual" : "Current plan"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {subLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : subscription ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-semibold">
                      {PLAN_LABELS[subscription.plan]?.[locale === "es" ? "es" : "en"] ?? subscription.plan}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {locale === "es" ? "Activo hasta" : "Active until"}{" "}
                      {new Date(subscription.endDate).toLocaleDateString(locale === "es" ? "es-BO" : "en-US")}
                    </p>
                  </div>
                  <Badge>{subscription.status}</Badge>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>{locale === "es" ? "Días restantes" : "Days remaining"}</span>
                    <span>{daysRemaining} {locale === "es" ? "días" : "days"}</span>
                  </div>
                  <Progress value={progressPct} className="h-2" />
                </div>
                <Separator />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => router.push(getLocalePath("/pricing"))}>
                    {locale === "es" ? "Cambiar plan" : "Change plan"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={handleCancelSubscription}
                    disabled={cancelling}
                  >
                    {cancelling && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                    {locale === "es" ? "Cancelar suscripción" : "Cancel subscription"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 space-y-3">
                <p className="text-muted-foreground text-sm">
                  {locale === "es" ? "No tienes una suscripción activa." : "You don't have an active subscription."}
                </p>
                <Button onClick={() => router.push(getLocalePath("/pricing"))}>
                  {locale === "es" ? "Ver planes" : "View plans"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {locale === "es" ? "Historial de pagos" : "Payment history"}
            </CardTitle>
            <CardDescription>
              {locale === "es" ? "Todos tus pagos y su estado actual." : "All your payments and their current status."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {paymentsLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : payments.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-6">
                {locale === "es" ? "No hay pagos registrados." : "No payments found."}
              </p>
            ) : (
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    <StatusIcon status={payment.status as PaymentStatus} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-medium text-sm">
                          {PLAN_LABELS[payment.plan]?.[locale === "es" ? "es" : "en"] ?? payment.plan}
                        </span>
                        {statusBadge(payment.status as PaymentStatus, locale)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {payment.amount} {payment.currency} · {new Date(payment.createdAt).toLocaleDateString(locale === "es" ? "es-BO" : "en-US")}
                      </p>
                      {payment.rejectedReason && (
                        <p className="text-xs text-red-600 mt-1">{payment.rejectedReason}</p>
                      )}
                      {/* Upload receipt for pending payments without a receipt */}
                      {payment.status === PaymentStatus.Pending && !payment.receiptUrl && (
                        <CldUploadWidget
                          uploadPreset="casasmap_uploads"
                          options={{ multiple: false, folder: "casasmap/receipts", resourceType: "image", clientAllowedFormats: ["jpg", "jpeg", "png", "webp", "pdf"], maxFileSize: 5000000 }}
                          onSuccess={(result: any) => {
                            if (result.event === "success") {
                              handleReceiptUpload(payment.id, result.info.secure_url);
                            }
                          }}
                        >
                          {({ open }) => (
                            <button
                              type="button"
                              onClick={() => { setUploadingFor(payment.id); open(); }}
                              className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              {uploadingFor === payment.id
                                ? <Loader2 className="h-3 w-3 animate-spin" />
                                : <Upload className="h-3 w-3" />}
                              {locale === "es" ? "Subir comprobante" : "Upload receipt"}
                            </button>
                          )}
                        </CldUploadWidget>
                      )}
                      {payment.receiptUrl && (
                        <a href={payment.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-1 inline-block">
                          {locale === "es" ? "Ver comprobante" : "View receipt"}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
