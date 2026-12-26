"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MessageCircle, Pin, Lock, Eye, ArrowLeft, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es, enUS } from "date-fns/locale";
import { toast } from "sonner";
import type { ForumTopic } from "@/lib/graphql/generated";

const FORUM_TOPICS = gql`
  query ForumTopicsPage($categoryId: String!) {
    forumTopics(categoryId: $categoryId) {
      id
      title
      content
      status
      isPinned
      isLocked
      viewCount
      categoryId
      authorId
      createdAt
      updatedAt
      author {
        id
        email
        profile {
          firstName
          lastName
          pictureUrl
        }
      }
      replies {
        id
      }
    }
  }
`;

const FORUM_CATEGORIES = gql`
  query ForumCategoryName {
    forumCategories {
      id
      name
      description
    }
  }
`;

const CREATE_TOPIC = gql`
  mutation CreateForumTopicInCategory(
    $createForumTopicInput: CreateForumTopicInput!
  ) {
    createForumTopic(createForumTopicInput: $createForumTopicInput) {
      id
      title
      categoryId
    }
  }
`;

export default function ForumCategoryPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const locale = params.locale as string;
  const categoryId = params.categoryId as string;
  const { isAuthenticated } = useAuthStore();

  const [newTopicOpen, setNewTopicOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const getLocalePath = (path: string) =>
    locale === "es" ? path : `/${locale}${path}`;

  const dateLocale = locale === "es" ? es : enUS;

  const { data: topicsData, loading: topicsLoading, refetch } = useQuery<{
    forumTopics: ForumTopic[];
  }>(FORUM_TOPICS, { variables: { categoryId } });

  const { data: catsData } = useQuery<{
    forumCategories: Array<{ id: string; name: string; description?: string }>;
  }>(FORUM_CATEGORIES);

  const category = catsData?.forumCategories?.find((c) => c.id === categoryId);

  // Redirect to forum home if the categoryId doesn't resolve to a real category
  useEffect(() => {
    if (catsData && !category) {
      const forumPath = locale === "es" ? "/forum" : `/${locale}/forum`;
      router.replace(forumPath);
    }
  }, [catsData, category, locale, router]);

  const [createTopic, { loading: creating }] = useMutation(CREATE_TOPIC, {
    onCompleted: (data) => {
      toast.success(
        locale === "es" ? "Tema creado" : "Topic created"
      );
      setNewTopicOpen(false);
      setTitle("");
      setContent("");
      void refetch();
      const created = data as { createForumTopic: { id: string } };
      router.push(
        getLocalePath(`/forum/${categoryId}/${created.createForumTopic.id}`)
      );
    },
    onError: () => {
      toast.error(locale === "es" ? "Error al crear el tema" : "Failed to create topic");
    },
  });

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const handleCreateTopic = () => {
    if (!title.trim() || !content.trim()) return;
    if (!UUID_RE.test(categoryId)) {
      toast.error(locale === "es" ? "Categoría inválida" : "Invalid category");
      return;
    }
    void createTopic({
      variables: {
        createForumTopicInput: { title: title.trim(), content: content.trim(), categoryId },
      },
    });
  };

  const activeTopics =
    (topicsData?.forumTopics ?? [])
      .filter((t) => t.status === "ACTIVE")
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Back + header */}
      <div className="flex items-center gap-3 mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push(getLocalePath("/forum"))}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">
            {category?.name ?? (locale === "es" ? "Categoría" : "Category")}
          </h1>
          {category?.description && (
            <p className="text-muted-foreground text-sm mt-0.5">
              {category.description}
            </p>
          )}
        </div>
        {isAuthenticated && (
          <Dialog open={newTopicOpen} onOpenChange={setNewTopicOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                {locale === "es" ? "Nuevo tema" : "New topic"}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {locale === "es" ? "Crear nuevo tema" : "Create new topic"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <Input
                  placeholder={locale === "es" ? "Título del tema" : "Topic title"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Textarea
                  placeholder={
                    locale === "es"
                      ? "Escribe tu mensaje aquí..."
                      : "Write your message here..."
                  }
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setNewTopicOpen(false)}
                  >
                    {locale === "es" ? "Cancelar" : "Cancel"}
                  </Button>
                  <Button
                    onClick={handleCreateTopic}
                    disabled={creating || !title.trim() || !content.trim()}
                  >
                    {locale === "es" ? "Publicar" : "Post"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Topics list */}
      {topicsLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : activeTopics.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16">
            <MessageCircle className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
            <p className="text-muted-foreground">
              {locale === "es"
                ? "No hay temas en esta categoría aún."
                : "No topics in this category yet."}
            </p>
            {isAuthenticated && (
              <Button className="mt-4" onClick={() => setNewTopicOpen(true)}>
                {locale === "es" ? "Crear el primero" : "Be the first"}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {activeTopics.map((topic) => (
            <Card
              key={topic.id}
              className="hover:shadow-sm transition-shadow cursor-pointer"
              onClick={() =>
                router.push(
                  getLocalePath(`/forum/${categoryId}/${topic.id}`)
                )
              }
            >
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {topic.isPinned && (
                      <Pin className="h-3.5 w-3.5 text-primary shrink-0" />
                    )}
                    {topic.isLocked && (
                      <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    )}
                    <h3 className="font-medium truncate">{topic.title}</h3>
                    {topic.isPinned && (
                      <Badge variant="secondary" className="text-xs shrink-0">
                        {locale === "es" ? "Fijado" : "Pinned"}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>
                      {topic.author?.profile?.firstName}{" "}
                      {topic.author?.profile?.lastName}
                    </span>
                    <span>·</span>
                    <span>
                      {formatDistanceToNow(new Date(topic.createdAt), {
                        addSuffix: true,
                        locale: dateLocale,
                      })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground shrink-0">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {topic.viewCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {topic.replies?.length ?? 0}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isAuthenticated && (
        <Card className="mt-6 border-dashed">
          <CardContent className="text-center py-6">
            <p className="text-muted-foreground mb-3">
              {locale === "es"
                ? "Inicia sesión para crear temas"
                : "Sign in to create topics"}
            </p>
            <Button
              variant="outline"
              onClick={() =>
                router.push(
                  getLocalePath("/login") +
                    `?returnUrl=${encodeURIComponent(pathname)}`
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
