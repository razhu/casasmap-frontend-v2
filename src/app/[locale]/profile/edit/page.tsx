"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordStrengthIndicator } from "@/components/auth/password-strength-indicator";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  useMeQuery,
  useUpdateProfileMutation,
  useUpdateUsernameMutation,
  useChangePasswordMutation,
} from "@/lib/graphql/generated";
import { useAuthStore } from "@/store/auth";
import { ProtectedRoute } from "@/components/auth/protected-route";

const profileSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be less than 50 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Username can only contain letters, numbers, underscores, and hyphens"
    )
    .optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phoneNumber: z.string().optional(),
  bio: z.string().optional(),
  birthdate: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must be different from the current one",
    path: ["newPassword"],
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export default function EditProfilePage() {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations("profile");
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const [isPasswordLoading, setIsPasswordLoading] = useState(false);

  const { data, loading } = useMeQuery();
  const [updateProfile] = useUpdateProfileMutation();
  const [updateUsername] = useUpdateUsernameMutation();
  const [changePassword] = useChangePasswordMutation();

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onChange",
  });

  const newPasswordValue = passwordForm.watch("newPassword");
  const confirmPasswordValue = passwordForm.watch("confirmPassword");

  // Re-trigger confirmPassword validation whenever newPassword changes
  useEffect(() => {
    if (confirmPasswordValue) {
      void passwordForm.trigger("confirmPassword");
    }
  }, [newPasswordValue, confirmPasswordValue, passwordForm]);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: "",
      firstName: "",
      lastName: "",
      phoneNumber: "",
      bio: "",
      birthdate: "",
    },
  });

  const hasUsername = !!data?.me?.username;

  useEffect(() => {
    if (data?.me) {
      const profile = data.me.profile;
      form.reset({
        username: data.me.username || "",
        firstName: profile?.firstName || "",
        lastName: profile?.lastName || "",
        phoneNumber: profile?.phoneNumber || "",
        bio: profile?.bio || "",
        birthdate: profile?.birthdate
          ? new Date(profile.birthdate).toISOString().split("T")[0]
          : "",
      });
    }
  }, [data, form]);

  const getLocalePath = (path: string) => {
    return locale === "es" ? path : `/${locale}${path}`;
  };

  const onSubmit = async (formData: ProfileFormValues) => {
    setIsLoading(true);
    try {
      // Update username if provided and not already set
      if (formData.username && !hasUsername) {
        await updateUsername({
          variables: {
            username: formData.username,
          },
        });
      }

      // Update profile
      await updateProfile({
        variables: {
          updateProfileInput: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            phoneNumber: formData.phoneNumber || undefined,
            bio: formData.bio || undefined,
            birthdate: formData.birthdate || undefined,
          },
        },
      });

      toast({
        title: t("success"),
        description: t("success"),
      });

      router.push(getLocalePath("/profile"));
    } catch (error: any) {
      toast({
        title: t("error"),
        description: error.message || t("error"),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onPasswordSubmit = async (data: ChangePasswordFormValues) => {
    setIsPasswordLoading(true);
    try {
      const result = await changePassword({
        variables: {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        },
      });

      const gqlError = result.error?.message || "";
      if (gqlError) {
        const friendlyMessage = gqlError.includes("Current password is incorrect")
          ? locale === "es"
            ? "La contraseña actual es incorrecta."
            : "Current password is incorrect."
          : locale === "es"
          ? "Error al cambiar la contraseña."
          : "Failed to change password.";
        toast({
          title: "Error",
          description: friendlyMessage,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: locale === "es" ? "Contraseña actualizada" : "Password updated",
        description:
          locale === "es"
            ? "Tu contraseña ha sido cambiada exitosamente."
            : "Your password has been changed successfully.",
      });
      passwordForm.reset();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          locale === "es"
            ? "Error de conexión. Intenta de nuevo."
            : "Connection error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsPasswordLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800 py-12 px-4">
        <div className="container mx-auto max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{t("edit")}</CardTitle>
              <CardDescription>{t("personalInfo")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("username")}</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            disabled={isLoading || hasUsername}
                            placeholder="johndoe"
                          />
                        </FormControl>
                        {hasUsername ? (
                          <p className="text-xs text-muted-foreground">
                            {locale === "es"
                              ? "El nombre de usuario no se puede cambiar una vez establecido"
                              : "Username cannot be changed once set"}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {locale === "es"
                              ? "Elige sabiamente, no podrás cambiarlo después"
                              : "Choose wisely, you won't be able to change it later"}
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("firstName")}</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={isLoading} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("lastName")}</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={isLoading} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="phoneNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("phone")}</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="+591 12345678"
                            {...field}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="birthdate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("birthdate")}</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} disabled={isLoading} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("bio")}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={
                              locale === "es"
                                ? "Cuéntanos sobre ti..."
                                : "Tell us about yourself..."
                            }
                            className="resize-none"
                            rows={4}
                            {...field}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-4">
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={isLoading}
                    >
                      {isLoading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      {t("save")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push(getLocalePath("/profile"))}
                      disabled={isLoading}
                    >
                      {t("cancel")}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
          {/* Change Password */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-xl">
                {locale === "es" ? "Cambiar contraseña" : "Change password"}
              </CardTitle>
              <CardDescription>
                {locale === "es"
                  ? "Ingresa tu contraseña actual y elige una nueva."
                  : "Enter your current password and choose a new one."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...passwordForm}>
                <form
                  onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={passwordForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {locale === "es"
                            ? "Contraseña actual"
                            : "Current password"}
                        </FormLabel>
                        <FormControl>
                          <PasswordInput
                            placeholder="••••••••"
                            {...field}
                            disabled={isPasswordLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Separator />
                  <FormField
                    control={passwordForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {locale === "es"
                            ? "Nueva contraseña"
                            : "New password"}
                        </FormLabel>
                        <FormControl>
                          <PasswordInput
                            placeholder="••••••••"
                            {...field}
                            disabled={isPasswordLoading}
                          />
                        </FormControl>
                        <PasswordStrengthIndicator
                          password={newPasswordValue}
                          locale={locale}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {locale === "es"
                            ? "Confirmar nueva contraseña"
                            : "Confirm new password"}
                        </FormLabel>
                        <FormControl>
                          <PasswordInput
                            placeholder="••••••••"
                            {...field}
                            disabled={isPasswordLoading}
                          />
                        </FormControl>
                        {confirmPasswordValue && newPasswordValue === confirmPasswordValue && (
                          <p className="text-sm text-green-600 flex items-center gap-1">
                            <span>✓</span>
                            {locale === "es" ? "Las contraseñas coinciden" : "Passwords match"}
                          </p>
                        )}
                        {confirmPasswordValue && newPasswordValue !== confirmPasswordValue && (
                          <p className="text-sm text-red-600 flex items-center gap-1">
                            <span>✗</span>
                            {locale === "es" ? "Las contraseñas no coinciden" : "Passwords don't match"}
                          </p>
                        )}
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    disabled={
                      isPasswordLoading || !passwordForm.formState.isValid
                    }
                  >
                    {isPasswordLoading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {locale === "es"
                      ? "Actualizar contraseña"
                      : "Update password"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  );
}
