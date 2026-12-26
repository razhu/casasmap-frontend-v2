"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  User,
  LogOut,
  Settings,
  Plus,
  Bookmark,
  CreditCard,
  MessageSquare,
  Heart,
  Moon,
  Sun,
  Globe,
  Menu,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationBell } from "./notification-bell";
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuthStore } from "@/store/auth";
import { AuthModal } from "@/components/auth/auth-modal";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

export function Navbar() {
  const params = useParams();
  const pathname = usePathname();
  const locale = params.locale as string;
  const [open, setOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuthStore();

  useEffect(() => { setMounted(true); }, []);

  const getLocalePath = (path: string) =>
    locale === "es" ? path : `/${locale}${path}`;

  const isActive = (href: string) => {
    const full = getLocalePath(href);
    return pathname === full || pathname?.startsWith(full + "/");
  };

  // Language switching — same logic as previous LanguageSwitcher
  const getLanguagePath = (lang: string) => {
    let base = pathname;
    if (locale === "en" && pathname.startsWith("/en")) base = pathname.slice(3) || "/";
    if (base.startsWith("/inmuebles/")) return lang === "es" ? "/properties" : "/en/properties";
    return lang === "es" ? base : `/${lang}${base}`;
  };

  const handleLogout = () => {
    logout();
    window.location.href = getLocalePath("/");
  };

  const getUserInitials = () => {
    if (user?.profile?.firstName && user?.profile?.lastName)
      return `${user.profile.firstName[0]}${user.profile.lastName[0]}`.toUpperCase();
    return user?.email?.[0]?.toUpperCase() || "U";
  };

  const navLinks = [
    { href: "/properties", label: locale === "es" ? "Inmuebles" : "Properties" },
    { href: "/pricing",    label: locale === "es" ? "Precios"    : "Pricing"    },
    { href: "/forum",      label: locale === "es" ? "Foro"       : "Forum"      },
    ...(user?.role?.name === "Admin" || user?.role?.name === "Super Admin"
      ? [{ href: "/admin", label: "Admin" }]
      : []),
    ...(user?.subscriptions?.[0]?.plan === "PREMIUM_PLUS"
      ? [{ href: "/reports", label: locale === "es" ? "Reportes" : "Reports" }]
      : []),
  ];

  // Inline lang/theme row — used in both dropdown and mobile sheet
  const LangThemeRow = () => (
    <div className="flex flex-col w-full">
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-sm flex items-center gap-2 text-muted-foreground">
          <Globe className="h-3.5 w-3.5" />
          {locale === "es" ? "Idioma" : "Language"}
        </span>
        <div className="flex gap-1">
          {["es", "en"].map((lang) => (
            <Link key={lang} href={getLanguagePath(lang)}>
              <button
                className={cn(
                  "px-2 py-0.5 rounded text-xs font-semibold transition-colors",
                  locale === lang
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {lang.toUpperCase()}
              </button>
            </Link>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-sm flex items-center gap-2 text-muted-foreground">
          {mounted && theme === "dark"
            ? <Moon className="h-3.5 w-3.5" />
            : <Sun className="h-3.5 w-3.5" />}
          {locale === "es" ? "Tema" : "Theme"}
        </span>
        <div className="flex gap-1">
          {(["light", "dark"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={cn(
                "p-1 rounded transition-colors",
                mounted && theme === t
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t === "light" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background border-b border-border h-16">
      <div className="container mx-auto px-4 h-full flex items-center justify-between">

        {/* Logo */}
        <Link href={getLocalePath("/")} className="flex items-center gap-2 shrink-0">
          <Building2 className="h-5 w-5 text-primary" />
          <span className="text-lg font-bold tracking-tight">CasasMap</span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden lg:flex items-center gap-6 ml-8">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={getLocalePath(link.href)}
              className={cn(
                "text-sm font-medium transition-colors hover:text-primary",
                isActive(link.href)
                  ? "text-primary border-b-2 border-primary pb-0.5"
                  : "text-foreground/70"
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="hidden md:flex items-center gap-2 ml-auto">
          {isAuthenticated && <NotificationBell locale={locale} />}

          <Link href={getLocalePath("/properties/new")}>
            <Button size="sm" variant="outline" className="font-medium">
              <Plus className="h-4 w-4 mr-1.5" />
              {locale === "es" ? "Publicar" : "Publish"}
            </Button>
          </Link>

          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={user?.profile?.pictureUrl || ""} alt={user?.email || ""} />
                    <AvatarFallback className="text-xs">{getUserInitials()}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-60" align="end" forceMount>
                <DropdownMenuLabel className="font-normal pb-2">
                  <p className="text-sm font-semibold truncate">
                    {user?.profile?.firstName
                      ? `${user.profile.firstName} ${user.profile.lastName || ""}`.trim()
                      : user?.email}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/profile")} className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Mi perfil" : "My profile"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/dashboard/properties")} className="cursor-pointer">
                    <Building2 className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Mis propiedades" : "My properties"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/favorites")} className="cursor-pointer">
                    <Heart className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Favoritos" : "Favorites"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/saved-searches")} className="cursor-pointer">
                    <Bookmark className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Búsquedas guardadas" : "Saved searches"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/messages")} className="cursor-pointer">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Consultas" : "Inquiries"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/dashboard/billing")} className="cursor-pointer">
                    <CreditCard className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Suscripción" : "Subscription"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={getLocalePath("/profile/edit")} className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    {locale === "es" ? "Configuración" : "Settings"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="p-0 focus:bg-transparent">
                  <LangThemeRow />
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  {locale === "es" ? "Cerrar sesión" : "Sign out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-1">
              <Button size="sm" onClick={() => setAuthModalOpen(true)}>
                {locale === "es" ? "Iniciar sesión" : "Sign in"}
              </Button>
              {/* Lang/theme for guests */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9">
                    <Globe className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="p-0 focus:bg-transparent">
                    <LangThemeRow />
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>

        {/* Mobile */}
        <div className="flex md:hidden items-center gap-2 ml-auto">
          {isAuthenticated && <NotificationBell locale={locale} />}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9">
                {isAuthenticated ? (
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.profile?.pictureUrl || ""} />
                    <AvatarFallback className="text-xs">{getUserInitials()}</AvatarFallback>
                  </Avatar>
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader className="mb-6">
                <SheetTitle>
                  {isAuthenticated ? (
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user?.profile?.pictureUrl || ""} />
                        <AvatarFallback>{getUserInitials()}</AvatarFallback>
                      </Avatar>
                      <div className="text-left">
                        <p className="text-sm font-semibold">
                          {user?.profile?.firstName
                            ? `${user.profile.firstName} ${user.profile.lastName || ""}`.trim()
                            : user?.email}
                        </p>
                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-base font-semibold">CasasMap</span>
                  )}
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-col gap-1">
                {/* Nav links */}
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={getLocalePath(link.href)}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                      isActive(link.href)
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                ))}

                <Link href={getLocalePath("/properties/new")} onClick={() => setOpen(false)}>
                  <Button className="w-full mt-3" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    {locale === "es" ? "Publicar propiedad" : "Publish property"}
                  </Button>
                </Link>

                {isAuthenticated && (
                  <>
                    <div className="border-t my-3" />
                    {[
                      { href: "/profile",                label: locale === "es" ? "Mi perfil"              : "My profile",        icon: User          },
                      { href: "/dashboard/properties",   label: locale === "es" ? "Mis propiedades"        : "My properties",     icon: Building2     },
                      { href: "/favorites",              label: locale === "es" ? "Favoritos"               : "Favorites",         icon: Heart         },
                      { href: "/saved-searches",         label: locale === "es" ? "Búsquedas guardadas"    : "Saved searches",    icon: Bookmark      },
                      { href: "/messages",               label: locale === "es" ? "Consultas"              : "Inquiries",         icon: MessageSquare },
                      { href: "/dashboard/billing",      label: locale === "es" ? "Suscripción"            : "Subscription",      icon: CreditCard    },
                      { href: "/profile/edit",           label: locale === "es" ? "Configuración"          : "Settings",          icon: Settings      },
                    ].map(({ href, label, icon: Icon }) => (
                      <Link key={href} href={getLocalePath(href)} onClick={() => setOpen(false)}
                        className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-foreground/70 hover:bg-muted hover:text-foreground transition-colors">
                        <Icon className="h-4 w-4" />
                        {label}
                      </Link>
                    ))}
                  </>
                )}

                <div className="border-t my-3" />
                <LangThemeRow />

                {isAuthenticated ? (
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors mt-2"
                  >
                    <LogOut className="h-4 w-4" />
                    {locale === "es" ? "Cerrar sesión" : "Sign out"}
                  </button>
                ) : (
                  <Button className="w-full mt-2" onClick={() => { setOpen(false); setAuthModalOpen(true); }}>
                    {locale === "es" ? "Iniciar sesión" : "Sign in"}
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} />
    </nav>
  );
}
