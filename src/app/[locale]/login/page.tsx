"use client";

import { useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth";

export default function LoginRedirectPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    const returnUrl = searchParams.get("returnUrl");
    // If already authenticated, redirect to returnUrl or home
    if (isAuthenticated) {
      const dest = returnUrl || (locale === "es" ? "/" : `/${locale}`);
      router.replace(dest);
    } else {
      // Redirect to home with modal trigger, preserving returnUrl
      const base = locale === "es" ? "/?auth=login" : `/${locale}?auth=login`;
      const homePath = returnUrl
        ? `${base}&returnUrl=${encodeURIComponent(returnUrl)}`
        : base;
      router.replace(homePath);
    }
  }, [isAuthenticated, router, locale, searchParams]);

  // Show loading state while redirecting
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">
          {locale === "es" ? "Redirigiendo..." : "Redirecting..."}
        </p>
      </div>
    </div>
  );
}
