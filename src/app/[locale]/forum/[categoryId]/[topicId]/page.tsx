"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { useParams, useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Lock,
  Pin,
  Trash2,
  Eye,
  MessageCircle,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es, enUS } from "date-fns/locale";
import { toast } from "sonner";
import type { ForumTopic as GqlForumTopic } from "@/lib/graphql/generated";

const FORUM_TOPIC_DETAIL = gql`
  query ForumTopicDetail($id: String!) {
    forumTopic(id: $id) {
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
        content
        status
        topicId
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
      }
    }
  }
`;

const CREATE_REPLY = gql`
  mutation CreateForumReplyInTopic(
    $createForumReplyInput: CreateForumReplyInput!
  ) {
    createForumReply(createForumReplyInput: $createForumReplyInput) {
      id
      content
      topicId
      createdAt
      author {
        id
        email
        profile {
          firstName
          lastName
          pictureUrl
        }
      }
    }
  }
`;

const DELETE_REPLY = gql`
  mutation DeleteForumReplyInTopic($id: String!) {
    deleteForumReply(id: $id) {
      id
    }
  }
`;

const DELETE_TOPIC = gql`
  mutation DeleteForumTopicDetail($id: String!) {
    deleteForumTopic(id: $id) {
      id
    }
  }
`;

function AuthorAvatar({
  profile,
  email,
}: {
  profile?: { firstName?: string | null; lastName?: string | null; pictureUrl?: string | null } | null;
  email?: string | null;
}) {
  const initials = profile?.firstName
    ? `${profile.firstName[0]}${profile.lastName?.[0] ?? ""}`.toUpperCase()
    : (email?.[0] ?? "U").toUpperCase();

  return (
    <Avatar className="h-8 w-8">
      <AvatarImage src={profile?.pictureUrl ?? ""} />
      <AvatarFallback className="text-xs">{initials}</AvatarFallback>
    </Avatar>
  );
}

export default function ForumTopicPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const locale = params.locale as string;
  const categoryId = params.categoryId as string;
  const topicId = params.topicId as string;
  const { user, isAuthenticated } = useAuthStore();

  const [replyContent, setReplyContent] = useState("");

  const getLocalePath = (path: string) =>
    locale === "es" ? path : `/${locale}${path}`;

  const dateLocale = locale === "es" ? es : enUS;

  const {
    data,
    loading,
    refetch,
  } = useQuery<{ forumTopic: GqlForumTopic }>(FORUM_TOPIC_DETAIL, {
    variables: { id: topicId },
  });

  const [createReply, { loading: posting }] = useMutation(CREATE_REPLY, {
    onCompleted: () => {
      setReplyContent("");
      void refetch();
      toast.success(locale === "es" ? "Respuesta publicada" : "Reply posted");
    },
    onError: () => {
      toast.error(locale === "es" ? "Error al publicar" : "Failed to post reply");
    },
  });

  const [deleteReply] = useMutation(DELETE_REPLY, {
    onCompleted: () => {
      void refetch();
      toast.success(locale === "es" ? "Respuesta eliminada" : "Reply deleted");
    },
    onError: () => {
      toast.error(locale === "es" ? "Error al eliminar" : "Failed to delete");
    },
  });

  const [deleteTopic] = useMutation(DELETE_TOPIC, {
    onCompleted: () => {
      toast.success(locale === "es" ? "Tema eliminado" : "Topic deleted");
      router.push(getLocalePath(`/forum/${categoryId}`));
    },
    onError: () => {
      toast.error(locale === "es" ? "Error al eliminar" : "Failed to delete");
    },
  });

  const topic = data?.forumTopic;
  const isAuthor = user?.id === topic?.authorId;
  const isLocked = topic?.isLocked;

  const activeReplies =
    topic?.replies?.filter((r) => r.status === "ACTIVE") ?? [];

  const handleReply = () => {
    if (!replyContent.trim()) return;
    void createReply({
      variables: {
        createForumReplyInput: { content: replyContent.trim(), topicId },
      },
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-3xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full rounded-xl" />
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-3xl text-center">
        <p className="text-muted-foreground">
          {locale === "es" ? "Tema no encontrado." : "Topic not found."}
        </p>
        <Button
          className="mt-4"
          onClick={() => router.push(getLocalePath(`/forum/${categoryId}`))}
        >
          {locale === "es" ? "Volver" : "Go back"}
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      {/* Back */}
      <Button
        variant="ghost"
        size="sm"
        className="mb-4 -ml-2"
        onClick={() => router.push(getLocalePath(`/forum/${categoryId}`))}
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        {locale === "es" ? "Volver a la categoría" : "Back to category"}
      </Button>

      {/* Topic header */}
      <div className="mb-6">
        <div className="flex items-start gap-2 mb-2">
          {topic.isPinned && <Pin className="h-4 w-4 text-primary mt-1 shrink-0" />}
          {topic.isLocked && (
            <Lock className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
          )}
          <h1 className="text-2xl font-bold leading-tight">{topic.title}</h1>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {topic.isPinned && (
            <Badge variant="secondary">
              {locale === "es" ? "Fijado" : "Pinned"}
            </Badge>
          )}
          {topic.isLocked && (
            <Badge variant="outline">
              {locale === "es" ? "Cerrado" : "Locked"}
            </Badge>
          )}
          <span className="flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {topic.viewCount}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle className="h-3.5 w-3.5" />
            {activeReplies.length}{" "}
            {locale === "es" ? "respuestas" : "replies"}
          </span>
        </div>
      </div>

      {/* Original post */}
      <Card className="mb-4 border-l-4 border-l-primary">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <AuthorAvatar
              profile={topic.author?.profile}
              email={topic.author?.email}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div>
                  <span className="font-medium text-sm">
                    {topic.author?.profile?.firstName}{" "}
                    {topic.author?.profile?.lastName}
                  </span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {formatDistanceToNow(new Date(topic.createdAt), {
                      addSuffix: true,
                      locale: dateLocale,
                    })}
                  </span>
                </div>
                {isAuthor && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      if (confirm(locale === "es" ? "¿Eliminar este tema?" : "Delete this topic?")) {
                        void deleteTopic({ variables: { id: topic.id } });
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap">{topic.content}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Replies */}
      {activeReplies.length > 0 && (
        <div className="space-y-3 mb-6">
          {activeReplies
            .slice()
            .sort(
              (a, b) =>
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime()
            )
            .map((reply) => (
              <Card key={reply.id}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <AuthorAvatar
                      profile={reply.author?.profile}
                      email={reply.author?.email}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div>
                          <span className="font-medium text-sm">
                            {reply.author?.profile?.firstName}{" "}
                            {reply.author?.profile?.lastName}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">
                            {formatDistanceToNow(new Date(reply.createdAt), {
                              addSuffix: true,
                              locale: dateLocale,
                            })}
                          </span>
                        </div>
                        {user?.id === reply.authorId && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            onClick={() => {
                              if (
                                confirm(
                                  locale === "es"
                                    ? "¿Eliminar esta respuesta?"
                                    : "Delete this reply?"
                                )
                              ) {
                                void deleteReply({ variables: { id: reply.id } });
                              }
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      <p className="text-sm whitespace-pre-wrap">
                        {reply.content}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      {/* Reply box */}
      {isAuthenticated && !isLocked ? (
        <Card>
          <CardContent className="p-4">
            <h3 className="font-medium text-sm mb-3">
              {locale === "es" ? "Tu respuesta" : "Your reply"}
            </h3>
            <Textarea
              placeholder={
                locale === "es"
                  ? "Escribe tu respuesta..."
                  : "Write your reply..."
              }
              rows={4}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="mb-3"
            />
            <div className="flex justify-end">
              <Button
                onClick={handleReply}
                disabled={posting || !replyContent.trim()}
              >
                {locale === "es" ? "Responder" : "Reply"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !isAuthenticated ? (
        <Card className="border-dashed">
          <CardContent className="text-center py-6">
            <p className="text-muted-foreground mb-3">
              {locale === "es"
                ? "Inicia sesión para responder"
                : "Sign in to reply"}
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
      ) : isLocked ? (
        <Card className="border-dashed">
          <CardContent className="text-center py-6 text-muted-foreground">
            <Lock className="h-5 w-5 mx-auto mb-2" />
            <p className="text-sm">
              {locale === "es"
                ? "Este tema está cerrado para respuestas."
                : "This topic is closed for replies."}
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
