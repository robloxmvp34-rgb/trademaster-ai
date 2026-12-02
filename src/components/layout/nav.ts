import {
  LayoutDashboard,
  Map,
  GraduationCap,
  Crosshair,
  History,
  Library,
  PlaySquare,
  Bot,
  Trophy,
  FlaskConical,
  NotebookPen,
  AlertTriangle,
  Calculator,
  CalendarClock,
  BarChart3,
  StickyNote,
  Settings,
  Medal,
  LineChart,
  Wallet,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group: "Learn" | "Practise" | "Track" | "Tools";
}

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, group: "Learn" },
  { href: "/roadmap", label: "My Learning Roadmap", icon: Map, group: "Learn" },
  { href: "/academy", label: "Trading Academy", icon: GraduationCap, group: "Learn" },
  { href: "/strategies", label: "Strategy Library", icon: Library, group: "Learn" },
  { href: "/videos", label: "YouTube Hub", icon: PlaySquare, group: "Learn" },
  { href: "/mentor", label: "AI Mentor", icon: Bot, group: "Learn" },
  { href: "/practice", label: "Chart Practice", icon: Crosshair, group: "Practise" },
  { href: "/replay", label: "Market Replay", icon: History, group: "Practise" },
  { href: "/challenges", label: "Daily Challenges", icon: Trophy, group: "Practise" },
  { href: "/backtesting", label: "Backtesting", icon: FlaskConical, group: "Practise" },
  { href: "/charts", label: "Live Charts", icon: LineChart, group: "Practise" },
  { href: "/paper", label: "Paper Trading", icon: Wallet, group: "Practise" },
  { href: "/journal", label: "Trading Journal", icon: NotebookPen, group: "Track" },
  { href: "/mistakes", label: "My Mistakes", icon: AlertTriangle, group: "Track" },
  { href: "/analytics", label: "Performance Analytics", icon: BarChart3, group: "Track" },
  { href: "/progress", label: "Achievements & Skills", icon: Medal, group: "Track" },
  { href: "/tracker", label: "Trader Tracker", icon: Users, group: "Track" },
  { href: "/notes", label: "My Notes", icon: StickyNote, group: "Track" },
  { href: "/risk", label: "Risk Calculators", icon: Calculator, group: "Tools" },
  { href: "/calendar", label: "Economic Calendar", icon: CalendarClock, group: "Tools" },
  { href: "/settings", label: "Settings", icon: Settings, group: "Tools" },
];
