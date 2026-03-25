import { TextAttributes } from "@opentui/core";
import { useKeyboard } from "@opentui/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  socket,
  type ConnectedUser,
  type PrivateMessage,
} from "../socket";

export const Route = createFileRoute("/chatarea")({
  validateSearch: (search: Record<string, unknown>) => ({
    username: typeof search.username === "string" ? search.username.trim() : "",
  }),
  component: ChatArea,
});

interface MessageEntry {
  id: string;
  senderLabel: string;
  content: string;
  direction: "incoming" | "outgoing";
}

const colors = {
  accent: "#ffb347",
  accentSoft: "#d8923b",
  background: "#140d05",
  panel: "#1c1208",
  panelSoft: "#24170a",
  textMuted: "#b38a5c",
  online: "#7ad98a",
  offline: "#ff7a7a",
};

const messageWindowSize = 12;

function upsertUser(users: ConnectedUser[], user: ConnectedUser) {
  const nextUsers = users.filter((entry) => entry.userID !== user.userID);
  return [...nextUsers, user];
}

function getPeers(users: ConnectedUser[], currentSocketID?: string) {
  return users.filter((user) => user.userID !== currentSocketID);
}

function getSelectedUser(peers: ConnectedUser[], selectedUserID: string) {
  if (!peers.length) {
    return undefined;
  }

  return peers.find((user) => user.userID === selectedUserID) ?? peers[0];
}

function getVisibleMessages(messages: MessageEntry[], scrollOffset: number) {
  const endIndex = messages.length - scrollOffset;
  const startIndex = Math.max(endIndex - messageWindowSize, 0);
  return messages.slice(startIndex, endIndex);
}

function ChatArea() {
  const navigate = useNavigate({ from: "/chatarea" });
  const { username } = Route.useSearch();
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [hasRecoveredSession, setHasRecoveredSession] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Connecting to the chat...");
  const [messageInput, setMessageInput] = useState("");
  const [users, setUsers] = useState<ConnectedUser[]>([]);
  const [selectedUserID, setSelectedUserID] = useState("");
  const [messageScrollOffset, setMessageScrollOffset] = useState(0);
  // Messages are stored per user so switching the left panel swaps conversations instantly.
  const [conversations, setConversations] = useState<
    Record<string, MessageEntry[]>
  >({});

  const peers = getPeers(users, socket.id);
  const selectedUser = getSelectedUser(peers, selectedUserID);
  const activeConversation = selectedUser
    ? conversations[selectedUser.userID] ?? []
    : [];
  const maxScrollOffset = Math.max(activeConversation.length - messageWindowSize, 0);
  const visibleMessages = getVisibleMessages(
    activeConversation,
    messageScrollOffset,
  );

  useKeyboard((event) => {
    if (event.name === "tab" && peers.length > 0) {
      const currentIndex = peers.findIndex((user) => user.userID === selectedUser?.userID);
      const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % peers.length : 0;
      setSelectedUserID(peers[nextIndex]!.userID);
      setMessageScrollOffset(0);
    }

    if (event.name === "pageup") {
      setMessageScrollOffset((current) => Math.min(current + 3, maxScrollOffset));
    }

    if (event.name === "pagedown") {
      setMessageScrollOffset((current) => Math.max(current - 3, 0));
    }
  });

  useEffect(() => {
    if (!username) {
      void navigate({ to: "/" });
      return;
    }

    // The chat screen owns the socket lifecycle while it is mounted.
    socket.connect();

    function onConnect() {
      setIsConnected(true);
      setHasRecoveredSession(socket.recovered);

      if (socket.recovered) {
        setStatusMessage("Reconnected and recovered the previous session");
        return;
      }

      setStatusMessage(`Connected as ${username}`);
      socket.emit("set_username", username);
    }

    function onDisconnect() {
      setIsConnected(false);
      setHasRecoveredSession(false);
      setStatusMessage("Disconnected from the chat server");
    }

    function onServerGreeting(message: string) {
      setStatusMessage(message);
    }

    function onServerNotice(message: string) {
      setStatusMessage(message);
    }

    function onUsers(nextUsers: ConnectedUser[]) {
      setUsers(nextUsers);

      // Keep the current target when possible, otherwise fall back to the first peer.
      const nextPeers = getPeers(nextUsers, socket.id);
      setSelectedUserID((current) => {
        if (current && nextPeers.some((user) => user.userID === current)) {
          return current;
        }

        return nextPeers[0]?.userID ?? "";
      });
    }

    function onUserConnected(user: ConnectedUser) {
      setUsers((current) => upsertUser(current, user));
      setSelectedUserID((current) => current || (user.userID === socket.id ? "" : user.userID));
    }

    function onUserDisconnected(userID: string) {
      setUsers((current) => current.filter((user) => user.userID !== userID));
      setSelectedUserID((current) => (current === userID ? "" : current));
    }

    function onPrivateMessage(message: PrivateMessage) {
      setConversations((current) => {
        const conversation = current[message.fromUserID] ?? [];

        return {
          ...current,
          [message.fromUserID]: [
            ...conversation,
            {
              id: `${message.fromUserID}-${conversation.length}`,
              senderLabel: message.fromUsername || message.fromUserID,
              content: message.content,
              direction: "incoming",
            },
          ],
        };
      });
      setSelectedUserID((current) => current || message.fromUserID);
      setMessageScrollOffset(0);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("server_greeting", onServerGreeting);
    socket.on("server_notice", onServerNotice);
    socket.on("users", onUsers);
    socket.on("user connected", onUserConnected);
    socket.on("user disconnected", onUserDisconnected);
    socket.on("private message", onPrivateMessage);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("server_greeting", onServerGreeting);
      socket.off("server_notice", onServerNotice);
      socket.off("users", onUsers);
      socket.off("user connected", onUserConnected);
      socket.off("user disconnected", onUserDisconnected);
      socket.off("private message", onPrivateMessage);
      socket.disconnect();
    };
  }, [navigate, username]);

  function handleMessageSubmit() {
    const normalizedMessage = messageInput.trim();

    if (!username) {
      setStatusMessage("Return home and choose a username first");
      return;
    }

    if (!selectedUser) {
      setStatusMessage("Wait for another user to join before sending a message");
      return;
    }

    if (!normalizedMessage) {
      setStatusMessage("Please fill the message field");
      return;
    }

    if (!isConnected) {
      setStatusMessage("Waiting for the chat server connection");
      return;
    }

    socket.emit("private message", {
      content: normalizedMessage,
      to: selectedUser.userID,
    });

    // Mirror the sent message locally so the conversation updates without waiting for a round-trip.
    setConversations((current) => {
      const conversation = current[selectedUser.userID] ?? [];

      return {
        ...current,
        [selectedUser.userID]: [
          ...conversation,
          {
            id: `outgoing-${selectedUser.userID}-${conversation.length}`,
            senderLabel: "You",
            content: normalizedMessage,
            direction: "outgoing",
          },
        ],
      };
    });

    setStatusMessage(`Message sent to ${selectedUser.username || selectedUser.userID}`);
    setMessageInput("");
    setMessageScrollOffset(0);
  }

  return (
    <box
      border
      borderStyle="rounded"
      borderColor={colors.accent}
      backgroundColor={colors.background}
      flexDirection="row"
      flexGrow={1}
      padding={1}
      gap={1}
    >
      <box
        width={26}
        border
        borderStyle="rounded"
        borderColor={colors.accentSoft}
        backgroundColor={colors.panel}
        flexDirection="column"
        padding={1}
      >
        <text fg={colors.accent} attributes={TextAttributes.BOLD} marginBottom={1}>
          Users
        </text>
        <text fg={colors.textMuted} marginBottom={1}>
          Signed in as {username}
        </text>
        {peers.length === 0 ? (
          <text fg={colors.textMuted}>No other users online</text>
        ) : (
          peers.map((user) => {
            const isSelected = user.userID === selectedUser?.userID;

            return (
              <box
                key={user.userID}
                border
                borderStyle="rounded"
                borderColor={isSelected ? colors.accent : colors.accentSoft}
                backgroundColor={isSelected ? colors.panelSoft : colors.panel}
                flexDirection="column"
                paddingLeft={1}
                paddingRight={1}
                marginBottom={1}
              >
                <text fg={isSelected ? colors.accent : "#ffffff"}>
                  {user.username || "Anonymous"}
                </text>
                <text fg={colors.textMuted}>
                  {isSelected ? "Active conversation" : "Press Tab to select"}
                </text>
              </box>
            );
          })
        )}
      </box>

      <box
        flexGrow={1}
        border
        borderStyle="rounded"
        borderColor={colors.accent}
        backgroundColor={colors.panel}
        flexDirection="column"
        padding={1}
      >
        <box justifyContent="space-between" marginBottom={1}>
          <text fg={colors.accent} attributes={TextAttributes.BOLD}>
            {selectedUser
              ? selectedUser.username || selectedUser.userID
              : "Private chat"}
          </text>
          <text fg={isConnected ? colors.online : colors.offline}>
            {isConnected ? "online" : "offline"}
          </text>
        </box>

        <text fg={colors.textMuted} marginBottom={1}>
          {hasRecoveredSession
            ? `${statusMessage} | session restored`
            : `${statusMessage} | Tab switches users, PgUp/PgDn scroll`}
        </text>

        <box
          border
          borderStyle="rounded"
          borderColor={colors.accentSoft}
          backgroundColor={colors.panelSoft}
          flexDirection="column"
          flexGrow={1}
          padding={1}
          marginBottom={1}
        >
          {!selectedUser ? (
            <text fg={colors.textMuted}>
              Choose a user from the left panel when someone joins.
            </text>
          ) : visibleMessages.length === 0 ? (
            <text fg={colors.textMuted}>
              No messages yet. Start the conversation.
            </text>
          ) : (
            visibleMessages.map((message) => (
              <box key={message.id} flexDirection="column" marginBottom={1}>
                <text
                  fg={
                    message.direction === "outgoing"
                      ? colors.accent
                      : "#ffffff"
                  }
                >
                  {message.senderLabel}
                </text>
                <text>{message.content}</text>
              </box>
            ))
          )}
        </box>

        <box
          border
          borderStyle="rounded"
          borderColor={colors.accent}
          backgroundColor={colors.panelSoft}
          paddingLeft={1}
          paddingRight={1}
        >
          <input
            placeholder={
              selectedUser ? "Write a private message" : "Wait for another user"
            }
            value={messageInput}
            onInput={setMessageInput}
            onSubmit={handleMessageSubmit}
            focused
            backgroundColor={colors.panelSoft}
            textColor="#ffffff"
            focusedBackgroundColor={colors.panelSoft}
            focusedTextColor="#ffffff"
            placeholderColor={colors.textMuted}
            cursorColor={colors.accent}
          />
        </box>
      </box>
    </box>
  );
}
