import React from 'react';
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { WorkspacePage } from "./pages/WorkspacePage";
import { RouteErrorBoundary } from "./components/RouteErrorBoundary";
const router = createBrowserRouter([
  {
    path: "/",
    element: <HomePage />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/workspace/:projectId",
    element: <WorkspacePage />,
    errorElement: <RouteErrorBoundary />,
  },
]);
export default function App() {
  return <RouterProvider router={router} />;
}