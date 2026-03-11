import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
    createRootRoute,
    createRoute,
    createRouter,
    RouterProvider,
    Outlet,
} from "@tanstack/react-router";

import "@/styles/globals.css";

import { HomePage } from "@/pages/HomePage";
import { GmCreatePage } from "@/pages/GmCreatePage";
import { GmConsolePage } from "@/pages/GmConsolePage";
import { JoinPage } from "@/pages/JoinPage";
import { VotingPage } from "@/pages/VotingPage";

// ---------------------------------------------------------------------------
// Route tree
// ---------------------------------------------------------------------------

const rootRoute = createRootRoute({
    component: () => <Outlet />,
});

const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: HomePage,
});

const gmRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/gm",
    component: GmCreatePage,
});

const gmConsoleRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/gm/$sessionId",
    component: GmConsolePage,
});

const joinRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/join",
    component: JoinPage,
});

const votingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/session/$sessionId",
    component: VotingPage,
});

const routeTree = rootRoute.addChildren([
    indexRoute,
    gmRoute,
    gmConsoleRoute,
    joinRoute,
    votingRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router;
    }
}

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------

const rootElement = document.getElementById("root")!;

if (!rootElement.innerHTML) {
    createRoot(rootElement).render(
        <StrictMode>
            <RouterProvider router={router} />
        </StrictMode>,
    );
}
