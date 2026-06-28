import type { ComponentType, SVGProps } from "react";
import { HistoryIcon, SlidersIcon, InfoIcon } from "../components/icons";
import DownloadHistory from "../pages/downloads";
import Preferences from "../pages/preferences";
import About from "../pages/about";

export type IconType = ComponentType<SVGProps<SVGSVGElement>>;

export interface NavProps {
  id: string;
  label: string;
  icon: IconType;
  component: ComponentType;
}

export const NAV: NavProps[] = [
  {
    id: "history",
    label: "Download History",
    icon: HistoryIcon,
    component: DownloadHistory,
  },
  {
    id: "preferences",
    label: "Preferences",
    icon: SlidersIcon,
    component: Preferences,
  },
  { id: "about", label: "About", icon: InfoIcon, component: About },
];
