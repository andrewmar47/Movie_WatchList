import type { RouteObject } from "react-router";
import Login from "./routes/Login";
import Home from "./routes/Home";
import ErrorPage from "./routes/Error";
import Movie from "./routes/Movie";
import ToWatchList from "./routes/ToWatchList";
import CompletedWatchList from "./routes/CompletedWatchList";

const routes: RouteObject[] = [
    { path: "/", element: <Home />, errorElement: <ErrorPage /> },
    { path: "/login", element: <Login /> },
    { path: "/towatchlist", element: <ToWatchList /> },
    { path: "/movie/:id", element: <Movie /> },
    { path: "/completedwatchlist", element: <CompletedWatchList />}
];

export default routes;