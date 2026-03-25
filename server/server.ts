import cors from "cors";
import express from "express";
import http from "http";
import { Server } from "socket.io";

interface PrivateMessage {
  content: string;
  fromUserID: string;
  fromUsername?: string;
}

interface PrivateMessagePayload {
  content: string;
  to: string;
}

interface ConnectedUser {
  userID: string;
  username?: string;
}

interface ServerToClientEvents {
  server_greeting: (message: string) => void;
  server_notice: (message: string) => void;
  users: (users: ConnectedUser[]) => void;
  "user connected": (user: ConnectedUser) => void;
  "private message": (message: PrivateMessage) => void;
  "user disconnected": (userID: string) => void;
}

interface ClientToServerEvents {
  set_username: (username: string) => void;
  "private message": (payload: PrivateMessagePayload) => void;
}

interface SocketData {
  username?: string;
}

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server<
  ClientToServerEvents,
  ServerToClientEvents,
  object,
  SocketData
>(server, {
  cors: {
    origin: "http://localhost:5173",
  },
  connectionStateRecovery: {
    // Keep session state long enough to restore short disconnects.
    maxDisconnectionDuration: 2 * 60 * 1000,

    skipMiddlewares: true,
  },
});

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // Socket.IO restores id/data automatically when recovery succeeds.
  if (socket.recovered) {
    console.log("Session recovered for:", socket.id, socket.data.username);
  } else {
    console.log("New or unrecoverable session:", socket.id);
  }

  // Username is stored on the socket so reconnects can restore it.
  socket.on("set_username", (username: string) => {
    const normalizedUsername = username.trim();

    if (!normalizedUsername) {
      socket.emit("server_notice", "Username cannot be empty");
      return;
    }

    socket.data.username = normalizedUsername;
    console.log("Client username:", normalizedUsername);
    socket.emit("server_greeting", `Hi ${normalizedUsername}!`);
    io.emit("user connected", {
      userID: socket.id,
      username: normalizedUsername,
    });
  });

  // Send the current user list to the newly connected client.
  const users: ConnectedUser[] = [];
  for (const [id, existingSocket] of io.of("/").sockets) {
    users.push({
      userID: id,
      username: existingSocket.data.username,
    });
  }
  socket.emit("users", users);

  // Private messages are forwarded only to the selected recipient.
  socket.on("private message", ({ content, to }) => {
    const normalizedContent = content.trim();

    if (!normalizedContent) {
      socket.emit("server_notice", "Message cannot be empty");
      return;
    }

    socket.to(to).emit("private message", {
      content: normalizedContent,
      fromUserID: socket.id,
      fromUsername: socket.data.username,
    });
  });

  // Other clients remove the user from their sidebar on disconnect.
  socket.on("disconnect", () => {
    socket.broadcast.emit("user disconnected", socket.id);
    console.log("User disconnected:", socket.id);
  });
});

server.listen(3001, () => {
  console.log("Server running on http://localhost:3001");
});
