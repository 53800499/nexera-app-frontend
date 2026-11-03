/**
 * Icônes du module Comptabilité — basées sur lucide-react.
 * Les noms d'export historiques sont conservés pour compatibilité.
 */
import React from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import {
  BookOpen,
  Scale,
  BadgeCheck,
  Landmark,
  Lock,
  BarChart3,
  FileDown,
  Workflow,
  Plus,
  Trash2,
  Eye,
  SquarePen,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Send,
  Users,
  Power,
  Archive,
  MousePointerClick,
  Download,
  Link as LinkLucide,
  ShieldCheck,
} from "lucide-react";

type IconProps = Omit<LucideProps, "ref"> & { className?: string };

function make(Icon: LucideIcon, defaultClass: string, name: string): React.FC<IconProps> {
  const C: React.FC<IconProps> = ({ className = defaultClass, ...props }) => (
    <Icon className={className} strokeWidth={1.75} aria-hidden="true" {...props} />
  );
  C.displayName = name;
  return C;
}

export const BookOpenIcon = make(BookOpen, "w-5 h-5", "BookOpenIcon");
export const ScaleBalanceIcon = make(Scale, "w-5 h-5", "ScaleBalanceIcon");
export const CheckStampIcon = make(BadgeCheck, "w-5 h-5", "CheckStampIcon");
export const BankIcon = make(Landmark, "w-5 h-5", "BankIcon");
export const LockClosedIcon = make(Lock, "w-5 h-5", "LockClosedIcon");
export const ChartBarIcon = make(BarChart3, "w-5 h-5", "ChartBarIcon");
export const DocumentArrowDownIcon = make(FileDown, "w-5 h-5", "DocumentArrowDownIcon");
export const CogFlowIcon = make(Workflow, "w-5 h-5", "CogFlowIcon");
export const PlusIcon = make(Plus, "w-5 h-5", "PlusIcon");
export const TrashIcon = make(Trash2, "w-5 h-5", "TrashIcon");
export const EyeIcon = make(Eye, "w-4 h-4", "EyeIcon");
export const PencilSquareIcon = make(SquarePen, "w-4 h-4", "PencilSquareIcon");
export const CheckCircleIcon = make(CheckCircle2, "w-4 h-4", "CheckCircleIcon");
export const XCircleIcon = make(XCircle, "w-4 h-4", "XCircleIcon");
export const ArrowPathIcon = make(RefreshCw, "w-4 h-4", "ArrowPathIcon");
export const PaperAirplaneIcon = make(Send, "w-4 h-4", "PaperAirplaneIcon");
export const UserGroupIcon = make(Users, "w-4 h-4", "UserGroupIcon");
export const PowerIcon = make(Power, "w-4 h-4", "PowerIcon");
export const ArchiveBoxIcon = make(Archive, "w-4 h-4", "ArchiveBoxIcon");
export const CursorArrowRaysIcon = make(MousePointerClick, "w-4 h-4", "CursorArrowRaysIcon");
export const ArrowDownTrayIcon = make(Download, "w-4 h-4", "ArrowDownTrayIcon");
export const LinkIcon = make(LinkLucide, "w-4 h-4", "LinkIcon");
export const ShieldCheckIcon = make(ShieldCheck, "w-4 h-4", "ShieldCheckIcon");
