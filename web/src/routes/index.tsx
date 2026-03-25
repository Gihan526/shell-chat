import { TextAttributes } from "@opentui/core";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({
  component: Home,
});

const colors = {
  accent: "#ffb347",
  accentSoft: "#d8923b",
  background: "#140d05",
  panel: "#1c1208",
  panelSoft: "#24170a",
  textMuted: "#b38a5c",
  danger: "#ff7a7a",
};

function Home() {
  const logoLines = [
    "      ████████████████████████      ",
    "    ██                        ██    ",
    "   ██                          ██   ",
    "   ██                          ██   ",
    "   ██       ███   ███   ███    ██   ",
    "   ██                          ██   ",
    "   ██                          ██   ",
    "    ██                        ██    ",
    "      ██████          ████████      ",
    "           ███      ███             ",
    "             ██    ██               ",
    "              ██  ██                ",
    "               ████                 ",
    "                ██                  ",
  ];
  const [username, setUsername] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  function handleSubmit() {
    const normalizedUsername = username.trim();

    if (!normalizedUsername) {
      setErrorMessage("Enter a username to continue");
      return;
    }

    setErrorMessage("");
    // Pass the username through route search so chat can restore its entry context.
    void navigate({
      to: "/chatarea",
      search: { username: normalizedUsername },
    });
  }

  return (
    <box
      border
      borderStyle="rounded"
      borderColor={colors.accent}
      backgroundColor={colors.background}
      flexGrow={1}
      justifyContent="center"
      alignItems="center"
      padding={2}
    >
      <box
        width={56}
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
      >
        <text fg={colors.accent} attributes={TextAttributes.BOLD} marginBottom={1}>
          shell chat
        </text>
        <text fg={colors.textMuted} marginBottom={1}>
          Enter your name to open the private chat workspace
        </text>

        <box
          border
          borderStyle="rounded"
          borderColor={colors.accentSoft}
          backgroundColor={colors.panel}
          width={44}
          paddingLeft={2}
          paddingRight={2}
          paddingTop={1}
          paddingBottom={1}
          flexDirection="column"
          alignItems="center"
          marginBottom={1}
        >
          {logoLines.map((line, index) => (
            <text
              key={`${index}-${line}`}
              fg={colors.accent}
              attributes={index === 4 ? TextAttributes.BOLD : TextAttributes.NONE}
            >
              {line}
            </text>
          ))}
        </box>

        <box
          border
          borderStyle="rounded"
          borderColor={colors.accent}
          backgroundColor={colors.panel}
          width={48}
          padding={1}
          marginBottom={1}
        >
          <box
            border
            borderStyle="rounded"
            borderColor={colors.accent}
            backgroundColor={colors.panelSoft}
            height={3}
            paddingLeft={1}
            paddingRight={1}
          >
            <input
              placeholder="Enter username"
              value={username}
              onInput={(value) => {
                setUsername(value);
                if (errorMessage) {
                  setErrorMessage("");
                }
              }}
              onSubmit={handleSubmit}
              focused
              backgroundColor={colors.panelSoft}
              textColor={colors.accent}
              focusedBackgroundColor={colors.panelSoft}
              focusedTextColor={colors.accent}
              placeholderColor={colors.accentSoft}
              cursorColor={colors.accent}
            />
          </box>
        </box>

        <text fg={errorMessage ? colors.danger : colors.textMuted}>
          {errorMessage || "Press Enter to continue"}
        </text>
      </box>
    </box>
  );
}
