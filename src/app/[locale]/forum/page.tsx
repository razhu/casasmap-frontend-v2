"use client";

import { useQuery } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageCircle, Pin, Lock, Users, TrendingUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es, enUS } from "date-fns/locale";
import type { ForumCategory } from "@/lib/graphql/generated";

const FORUM_CATEGORIES = gql`
  query ForumCategories {
    forumCategories {
      id
      name
      description
      order
      status
      topics {
        id
        status
        isPinned
        isLocked
        viewCount
        createdAt
        author {
          id
          email
          profile {
            firstName
            lastName
          }
        }
        replies {
          id
        }
      }
    }
  }
`;

export default function ForumPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const { isAuthenticated } = useAuthStore();

  const { data, loading } = useQuery<{ forumCategories: ForumCategory[] }>(
    FORUM_CATEGORIES
  );

  const getLocalePath = (path: string) =>
    locale === "es" ? path : `/${locale}${path}`;

  const dateLocale = locale === "es" ? es : enUS;

  const activeCats =
    data?.forumCategories?.filter((c) => c.status === "ACTIVE") ?? [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">
            {locale === "es" ? "Foro de la Comunidad" : "Community Forum"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {locale === "es"
              ? "Discute, consulta y comparte sobre bienes raíces en Bolivia"
              : "Discuss, ask and share about real estate in Bolivia"}
          </p>
        </div>
        {isAuthenticated && (
          <Button onClick={() => router.push(getLocalePath("/forum/new-topic"))}>
            <MessageCircle className="h-4 w-4 mr-2" />
            {locale === "es" ? "Nuevo tema" : "New topic"}
          </Button>
        )}
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          {
            icon: MessageCircle,
            label: locale === "es" ? "Categorías" : "Categories",
            value: activeCats.length,
          },
          {
            icon: TrendingUp,
            label: locale === "es" ? "Temas" : "Topics",
            value: activeCats.reduce(
              (sum, c) => sum + (c.topics?.length ?? 0),
              0
            ),
          },
          {
            icon: Users,
            label: locale === "es" ? "Respuestas" : "Replies",
            value: activeCats.reduce(
              (sum, c) =>
                sum +
                (c.topics?.reduce(
                  (s, t) => s + (t.replies?.length ?? 0),
                  0
                ) ?? 0),
              0
            ),
          },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-3 p-4">
              <Icon className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{loading ? "—" : value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Categories */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      ) : activeCats.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16 text-muted-foreground">
            {locale === "es"
              ? "No hay categorías disponibles aún."
              : "No categories available yet."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {activeCats
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
            .map((category) => {
              const activeTopics =
                category.topics?.filter((t) => t.status === "ACTIVE") ?? [];
              const totalReplies = activeTopics.reduce(
                (s, t) => s + (t.replies?.length ?? 0),
                0
              );
              const latestTopic = activeTopics.sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime()
              )[0];

              return (
                <Card
                  key={category.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() =>
                    router.push(getLocalePath(`/forum/${category.id}`))
                  }
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <MessageCircle className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">
                            {category.name}
                          </CardTitle>
                          {category.description && (
                            <CardDescription className="mt-0.5">
                              {category.description}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm text-muted-foreground shrink-0">
                        <span className="flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {activeTopics.length}{" "}
                          {locale === "es" ? "temas" : "topics"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {totalReplies}{" "}
                          {locale === "es" ? "respuestas" : "replies"}
                        </span>
                      </div>
                    </div>
                  </CardHeader>

                  {latestTopic && (
                    <CardContent className="pt-0">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground border-t pt-3">
                        <span className="font-medium text-foreground truncate max-w-xs">
                          {latestTopic.isPinned && (
                            <Pin className="h-3 w-3 inline mr-1 text-primary" />
                          )}
                          {latestTopic.isLocked && (
                            <Lock className="h-3 w-3 inline mr-1 text-muted-foreground" />
                          )}
                          {locale === "es" ? "Último: " : "Latest: "}
                        </span>
                        <span>
                          {formatDistanceToNow(new Date(latestTopic.createdAt), {
                            addSuffix: true,
                            locale: dateLocale,
                          })}
                        </span>
                        {latestTopic.author?.profile?.firstName && (
                          <Badge variant="secondary" className="text-xs">
                            {latestTopic.author.profile.firstName}{" "}
                            {latestTopic.author.profile.lastName}
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
        </div>
      )}

      {!isAuthenticated && (
        <Card className="mt-8 border-dashed">
          <CardContent className="text-center py-8">
            <MessageCircle className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <p className="font-medium mb-2">
              {locale === "es"
                ? "Inicia sesión para participar en el foro"
                : "Sign in to participate in the forum"}
            </p>
            <Button
              onClick={() =>
                router.push(
                  getLocalePath("/login") +
                    `?returnUrl=${encodeURIComponent(getLocalePath("/forum"))}`
                )
              }
            >
              {locale === "es" ? "Iniciar sesión" : "Sign in"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
