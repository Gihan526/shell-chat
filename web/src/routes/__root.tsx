import { type KeyEvent, TextAttributes } from "@opentui/core";
import { useKeyboard, useRenderer } from "@opentui/react";
import {
  createRootRoute,
  Outlet,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <box alignItems="center" justifyContent="center" flexGrow={1}>
      <box flexDirection="column" alignItems="center">
        <text fg="red" attributes={TextAttributes.BOLD}>
          Screen Not Found
        </text>
        <text attributes={TextAttributes.DIM}>
          Press [1] to go back to the home screen
        </text>
      </box>
    </box>
  );
}

function RootLayout() {
  const router = useRouter();
  const renderer = useRenderer();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  // Keep app-level shortcuts in one place so every screen behaves the same.
  useKeyboard((event: KeyEvent) => {
    if (event.name === "1") router.navigate({ to: "/" });
    if (event.name === "q") renderer.destroy();
  });

  return (
    <box flexDirection="column" flexGrow={1}>
      <box
        flexDirection="row"
        justifyContent="space-between"
        paddingLeft={1}
        paddingRight={1}
        borderStyle="single"
        border={["bottom"]}
      >
        <text attributes={TextAttributes.BOLD}>
          shell chat
        </text>
        <text attributes={TextAttributes.DIM}>Current: {currentPath}</text>
      </box>

      <box flexGrow={1} padding={1}>
        <Outlet />
      </box>

      <box
        flexDirection="row"
        justifyContent="center"
        gap={2}
        paddingTop={1}
        paddingBottom={1}
        borderStyle="single"
        border={["top"]}
      >
        <text attributes={currentPath === "/" ? TextAttributes.BOLD : TextAttributes.NONE}>
          [1] Home
        </text>
        <text attributes={TextAttributes.DIM}>[q] Quit</text>
      </box>
    </box>
  );
}
