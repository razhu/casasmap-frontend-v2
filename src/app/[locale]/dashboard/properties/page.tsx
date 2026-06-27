"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus, Eye, Edit, Trash2, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useMyPropertiesQuery, useDeletePropertyMutation } from "@/lib/graphql/generated";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

export default function DashboardPropertiesPage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const [page, setPage] = useState(1);
  const limit = 10;
  const { toast } = useToast();
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string; title: string }>({ open: false, id: "", title: "" });
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, refetch } = useMyPropertiesQuery({
    variables: { page, limit },
    fetchPolicy: "network-only",
  });

  const [deleteProperty] = useDeletePropertyMutation();

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProperty({ variables: { id: deleteDialog.id } });
      toast({ title: locale === "es" ? "Propiedad eliminada" : "Property deleted" });
      setDeleteDialog({ open: false, id: "", title: "" });
      refetch();
    } catch (err: any) {
      toast({ title: locale === "es" ? "Error" : "Error", description: err?.message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const getLocalePath = (path: string) => {
    return locale === "es" ? path : `/${locale}${path}`;
  };

  const formatPrice = (priceUS?: number | null) => {
    if (!priceUS) return "-";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(priceUS);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(
      locale === "es" ? "es-BO" : "en-US",
      { year: "numeric", month: "short", day: "numeric" },
    );
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      ACTIVE: {
        label: locale === "es" ? "Activo" : "Active",
        variant: "default",
      },
      PENDING: {
        label: locale === "es" ? "Pendiente" : "Pending",
        variant: "secondary",
      },
      REJECTED: {
        label: locale === "es" ? "Rechazado" : "Rejected",
        variant: "destructive",
      },
      SOLD: { label: locale === "es" ? "Vendido" : "Sold", variant: "outline" },
      RENTED: {
        label: locale === "es" ? "Alquilado" : "Rented",
        variant: "outline",
      },
    };

    const statusInfo = statusMap[status] || {
      label: status,
      variant: "secondary",
    };
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  const properties = data?.myProperties?.data || [];
  const meta = data?.myProperties?.meta;

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <p>{tCommon("loading")}</p>
        </div>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>{locale === "es" ? "Error" : "Error"}</CardTitle>
              <CardDescription>
                {locale === "es"
                  ? "No se pudieron cargar tus propiedades"
                  : "Could not load your properties"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error.message}</p>
            </CardContent>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
        <div className="container mx-auto max-w-7xl">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {locale === "es" ? "Mis Propiedades" : "My Properties"}
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                {locale === "es"
                  ? "Administra tus propiedades publicadas"
                  : "Manage your published properties"}
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => router.push(getLocalePath("/properties/new"))}
            >
              <Plus className="h-5 w-5 mr-2" />
              {locale === "es" ? "Nueva Propiedad" : "New Property"}
            </Button>
          </div>

          {/* Properties Table */}
          <Card>
            <CardHeader>
              <CardTitle>
                {locale === "es" ? "Todas las Propiedades" : "All Properties"}
              </CardTitle>
              <CardDescription>
                {meta?.total || 0}{" "}
                {locale === "es"
                  ? meta?.total === 1
                    ? "propiedad"
                    : "propiedades"
                  : meta?.total === 1
                    ? "property"
                    : "properties"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {properties.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">
                    {locale === "es"
                      ? "No tienes propiedades publicadas"
                      : "You don't have any published properties"}
                  </p>
                  <Button
                    onClick={() =>
                      router.push(getLocalePath("/properties/new"))
                    }
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {locale === "es"
                      ? "Publicar Primera Propiedad"
                      : "Publish First Property"}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>
                            {locale === "es" ? "Propiedad" : "Property"}
                          </TableHead>
                          <TableHead>
                            {locale === "es" ? "Precio" : "Price"}
                          </TableHead>
                          <TableHead>
                            {locale === "es" ? "Estado" : "Status"}
                          </TableHead>
                          <TableHead>
                            {locale === "es" ? "Vistas" : "Views"}
                          </TableHead>
                          <TableHead>
                            {locale === "es" ? "Fecha" : "Date"}
                          </TableHead>
                          <TableHead className="text-right">
                            {locale === "es" ? "Acciones" : "Actions"}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {properties.map((property) => (
                          <TableRow key={property.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                {property.media?.[0]?.url && (
                                  <img
                                    src={property.media[0].url}
                                    alt={property.title}
                                    className="w-16 h-16 object-cover rounded"
                                  />
                                )}
                                <div>
                                  <p className="font-medium">
                                    {property.title}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {property.city?.name}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              {formatPrice(property.priceUS)}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(property.status)}
                            </TableCell>
                            <TableCell>
                              {property.analytics?.views || 0}
                            </TableCell>
                            <TableCell>
                              {formatDate(property.createdAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button variant="ghost" size="sm" asChild>
                                  <Link
                                    href={getLocalePath(
                                      `/dashboard/analytics/${property.id}`,
                                    )}
                                  >
                                    <BarChart3 className="h-4 w-4" />
                                  </Link>
                                </Button>
                                <Button variant="ghost" size="sm" asChild>
                                  <Link
                                    href={getLocalePath(
                                      `/properties/${property.id}`,
                                    )}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Link>
                                </Button>
                                <Button variant="ghost" size="sm" asChild>
                                  <Link
                                    href={getLocalePath(
                                      `/properties/${property.id}/edit`,
                                    )}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Link>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeleteDialog({ open: true, id: property.id, title: property.title })}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {meta && meta.totalPages > 1 && (
                    <div className="flex justify-center gap-2 mt-6">
                      <Button
                        variant="outline"
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                      >
                        {locale === "es" ? "Anterior" : "Previous"}
                      </Button>
                      <span className="flex items-center px-4">
                        {locale === "es" ? "Página" : "Page"} {page}{" "}
                        {locale === "es" ? "de" : "of"} {meta.totalPages}
                      </span>
                      <Button
                        variant="outline"
                        disabled={page === meta.totalPages}
                        onClick={() => setPage(page + 1)}
                      >
                        {locale === "es" ? "Siguiente" : "Next"}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{locale === "es" ? "Eliminar propiedad" : "Delete property"}</DialogTitle>
            <DialogDescription>{deleteDialog.title}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {locale === "es" ? "Esta acción no se puede deshacer." : "This action cannot be undone."}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog({ open: false, id: "", title: "" })}>
              {locale === "es" ? "Cancelar" : "Cancel"}
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              <Trash2 className="h-4 w-4 mr-2" />
              {locale === "es" ? "Eliminar" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
