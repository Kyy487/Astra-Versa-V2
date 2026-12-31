import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { DroneProvider } from "./components/layout/DroneProvider";
import { router } from "./routes";

export default function App() {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", "#050505");
    }
  }, []);

  return (
    <DroneProvider>
      <RouterProvider router={router} />
    </DroneProvider>
  );
}
