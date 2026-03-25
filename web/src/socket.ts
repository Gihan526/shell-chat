import { io, type Socket } from "socket.io-client";

export interface ConnectedUser {
  userID: string;
  username?: string;
}

export interface PrivateMessage {
  content: string;
  fromUserID: string;
  fromUsername?: string;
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
  "private message": (payload: { content: string; to: string }) => void;
}

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(
  "http://localhost:3001",
  {
    autoConnect: false,
  },
);
