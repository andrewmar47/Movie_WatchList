import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from 'react-router';
import routes from "./routes";
import { AuthProvider } from "./Auth";

const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL, });

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <AuthProvider>
            <RouterProvider router={router} />
        </AuthProvider>
    </StrictMode>
);