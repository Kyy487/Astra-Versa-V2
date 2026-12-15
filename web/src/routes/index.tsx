import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { DetailLayout } from "../components/layout/DetailLayout";
import { BatteryPage } from "../pages/BatteryPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DropControlPage } from "../pages/DropControlPage";
import { MapPage } from "../pages/MapPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { SettingsPage } from "../pages/SettingsPage";
import { ThrusterTestPage } from "../pages/ThrusterTestPage";
import { WeatherPage } from "../pages/WeatherPage";
import {
  BatteryDetailPage,
  DropDetailPage,
  FlightDetailPage,
  MapDetailPage,
  SeedDetailPage,
  StatusDetailPage,
  ThrusterDetailPage,
  VideoDetailPage,
  WeatherDetailPage,
} from "../pages/detail/DetailPages";

export const routes: RouteObject[] = [
  { path: "/", element: <Navigate to="/dashboard" replace /> },
  { path: "/dashboard", element: <DashboardPage /> },
  { path: "/map", element: <MapPage /> },
  { path: "/video", element: <Navigate to="/map" replace /> },
  { path: "/drop", element: <DropControlPage /> },
  { path: "/thruster", element: <ThrusterTestPage /> },
  { path: "/battery", element: <BatteryPage /> },
  { path: "/weather", element: <WeatherPage /> },
  { path: "/settings", element: <SettingsPage /> },
  {
    element: <AppLayout />,
    children: [
      { path: "seed", element: <Navigate to="/drop" replace /> },
      { path: "history", element: <Navigate to="/map" replace /> },
      { path: "flights", element: <Navigate to="/map" replace /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    path: "/detail",
    element: <DetailLayout />,
    children: [
      { index: true, element: <Navigate to="/detail/status" replace /> },
      { path: "status", element: <StatusDetailPage /> },
      { path: "peta", element: <MapDetailPage /> },
      { path: "drop", element: <DropDetailPage /> },
      { path: "thruster", element: <ThrusterDetailPage /> },
      { path: "baterai", element: <BatteryDetailPage /> },
      { path: "benih", element: <SeedDetailPage /> },
      { path: "video", element: <VideoDetailPage /> },
      { path: "cuaca", element: <WeatherDetailPage /> },
      { path: "penerbangan", element: <FlightDetailPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
