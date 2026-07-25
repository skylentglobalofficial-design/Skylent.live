import {
  Target, TrendingUp, Lightbulb, Brain, BarChart3, Code, Coffee, Terminal,
  Users, BookOpen, FolderCheck, Briefcase, Rocket, Award, CheckCircle,
  GraduationCap, Wrench, BookMarked, Handshake, Play, Layout, Medal,
  FileText, Settings, Upload, PlusCircle, Pencil, Trash2, FlaskConical,
  Database, Table2, LayoutDashboard,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  Target, TrendingUp, Lightbulb, Brain, BarChart3, Code, Coffee, Terminal,
  Users, BookOpen, FolderCheck, Briefcase, Rocket, Award, CheckCircle,
  GraduationCap, Wrench, BookMarked, Handshake, Play, Layout, Medal,
  FileText, Settings, Upload, PlusCircle, Pencil, Trash2, FlaskConical,
  Database, Table2, LayoutDashboard,
};

export const getIcon = (name: string): LucideIcon => iconMap[name] ?? Target;
