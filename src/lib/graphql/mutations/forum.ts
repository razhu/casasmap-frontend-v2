import { gql } from "@apollo/client";

export const CREATE_FORUM_TOPIC = gql`
  mutation CreateForumTopic($createForumTopicInput: CreateForumTopicInput!) {
    createForumTopic(createForumTopicInput: $createForumTopicInput) {
      id
      title
      content
      categoryId
      createdAt
    }
  }
`;

export const CREATE_FORUM_REPLY = gql`
  mutation CreateForumReply($createForumReplyInput: CreateForumReplyInput!) {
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

export const DELETE_FORUM_TOPIC = gql`
  mutation DeleteForumTopic($id: String!) {
    deleteForumTopic(id: $id) {
      id
    }
  }
`;

export const DELETE_FORUM_REPLY = gql`
  mutation DeleteForumReply($id: String!) {
    deleteForumReply(id: $id) {
      id
    }
  }
`;
