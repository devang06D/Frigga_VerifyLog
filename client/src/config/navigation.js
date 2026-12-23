import {
  LayoutDashboard,
  FolderKanban,
  Activity,
  ClipboardCheck,
  ChartNoAxesCombined,
  FileText,
  Users,
  Settings
} from "lucide-react";

export const NAVIGATION_SECTIONS = [
  {
    title: "Workspace",
    items: [
      {
        label: "Dashboard",
        to: "/dashboard",
        icon: LayoutDashboard,
        end: true
      },
      {
        label: "Projects",
        to: "/projects",
        icon: FolderKanban
      },
      {
        label: "AI Activities",
        to: "/activities",
        icon: Activity
      },
      {
        label: "Review Queue",
        to: "/reviews",
        icon: ClipboardCheck
      },
      {
        label: "Analytics",
        to: "/analytics",
        icon: ChartNoAxesCombined
      },
      {
        label: "Reports",
        to: "/reports",
        icon: FileText
      }
    ]
  },
  {
    title: "Management",
    items: [
      {
        label: "Team Management",
        to: "/team",
        icon: Users
      },
      {
        label: "Settings",
        to: "/settings",
        icon: Settings
      }
    ]
  }
];

export function buildBreadcrumbs(pathname) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return [{ label: "Dashboard", to: "/dashboard" }];
  }

  const labelMap = {
    dashboard: "Dashboard",
    projects: "Projects",
    activities: "AI Activities",
    new: "New Activity",
    edit: "Edit Activity",
    reviews: "Review Queue",
    analytics: "Analytics",
    reports: "Reports",
    team: "Team Management",
    settings: "Settings"
  };

  const crumbs = [];
  let path = "";

  segments.forEach((segment, index) => {
    path += `/${segment}`;

    const isId = /^[a-f0-9]{24}$/i.test(segment);
    const label = isId
      ? `Details (${segment.slice(-6)})`
      : labelMap[segment] || segment.replaceAll("-", " ");

    crumbs.push({
      label,
      to: index === segments.length - 1 ? null : path
    });
  });

  return crumbs;
}
