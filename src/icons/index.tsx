/**
 * Bibliothèque d'icônes centralisée — 100 % lucide-react.
 *
 * Les noms d'export historiques (PlusIcon, TrashBinIcon, CalenderIcon, ...) sont
 * conservés afin de ne casser aucun import existant (`import { X } from "@/icons"`).
 * Chaque icône accepte toutes les props lucide (className, size, strokeWidth, color...).
 */
import React, { forwardRef } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import {
  Plus,
  X,
  Box,
  CheckCircle2,
  AlertTriangle,
  Info,
  OctagonAlert,
  Zap,
  ArrowUp,
  ArrowDown,
  Folder,
  Video,
  Music,
  LayoutGrid,
  File,
  Download,
  ArrowRight,
  Users,
  Package,
  Sparkles,
  CircleDollarSign,
  Trash2,
  ChevronUp,
  ChevronDown,
  Pencil,
  Check,
  ChevronLeft,
  Send,
  Lock,
  Mail,
  User,
  CalendarDays,
  Eye,
  EyeOff,
  Clock,
  Copy,
  UserCircle,
  ListTodo,
  List,
  Table,
  FileText,
  PieChart,
  Boxes,
  Plug,
  BookOpen,
  MoreHorizontal,
  MessageSquare,
  MoreVertical,
  Bell,
} from "lucide-react";

/** Fabrique une icône avec une taille par défaut homogène (20px) dans tout le système. */
function withDefaults(Icon: LucideIcon, displayName: string, defaultSize = 20) {
  const Wrapped = forwardRef<SVGSVGElement, LucideProps>(function Wrapped(props, ref) {
    return <Icon ref={ref} size={defaultSize} strokeWidth={1.75} aria-hidden="true" {...props} />;
  });
  Wrapped.displayName = displayName;
  return Wrapped;
}

export const PlusIcon = withDefaults(Plus, "PlusIcon");
export const CloseIcon = withDefaults(X, "CloseIcon");
export const BoxIcon = withDefaults(Box, "BoxIcon");
export const CheckCircleIcon = withDefaults(CheckCircle2, "CheckCircleIcon");
export const AlertIcon = withDefaults(AlertTriangle, "AlertIcon");
export const InfoIcon = withDefaults(Info, "InfoIcon");
export const ErrorIcon = withDefaults(OctagonAlert, "ErrorIcon");
export const BoltIcon = withDefaults(Zap, "BoltIcon");
export const ArrowUpIcon = withDefaults(ArrowUp, "ArrowUpIcon");
export const ArrowDownIcon = withDefaults(ArrowDown, "ArrowDownIcon");
export const FolderIcon = withDefaults(Folder, "FolderIcon");
export const VideoIcon = withDefaults(Video, "VideoIcon");
export const AudioIcon = withDefaults(Music, "AudioIcon");
export const GridIcon = withDefaults(LayoutGrid, "GridIcon");
export const FileIcon = withDefaults(File, "FileIcon");
export const DownloadIcon = withDefaults(Download, "DownloadIcon");
export const ArrowRightIcon = withDefaults(ArrowRight, "ArrowRightIcon");
export const GroupIcon = withDefaults(Users, "GroupIcon");
export const BoxIconLine = withDefaults(Package, "BoxIconLine");
export const ShootingStarIcon = withDefaults(Sparkles, "ShootingStarIcon");
export const DollarLineIcon = withDefaults(CircleDollarSign, "DollarLineIcon");
export const TrashBinIcon = withDefaults(Trash2, "TrashBinIcon");
export const AngleUpIcon = withDefaults(ChevronUp, "AngleUpIcon");
export const AngleDownIcon = withDefaults(ChevronDown, "AngleDownIcon");
export const PencilIcon = withDefaults(Pencil, "PencilIcon");
export const CheckLineIcon = withDefaults(Check, "CheckLineIcon");
export const CloseLineIcon = withDefaults(X, "CloseLineIcon");
export const ChevronDownIcon = withDefaults(ChevronDown, "ChevronDownIcon");
export const ChevronUpIcon = withDefaults(ChevronUp, "ChevronUpIcon");
export const PaperPlaneIcon = withDefaults(Send, "PaperPlaneIcon");
export const LockIcon = withDefaults(Lock, "LockIcon");
export const EnvelopeIcon = withDefaults(Mail, "EnvelopeIcon");
export const UserIcon = withDefaults(User, "UserIcon");
export const CalenderIcon = withDefaults(CalendarDays, "CalenderIcon");
export const EyeIcon = withDefaults(Eye, "EyeIcon");
export const EyeCloseIcon = withDefaults(EyeOff, "EyeCloseIcon");
export const TimeIcon = withDefaults(Clock, "TimeIcon");
export const CopyIcon = withDefaults(Copy, "CopyIcon");
export const ChevronLeftIcon = withDefaults(ChevronLeft, "ChevronLeftIcon");
export const UserCircleIcon = withDefaults(UserCircle, "UserCircleIcon");
export const TaskIcon = withDefaults(ListTodo, "TaskIcon");
export const ListIcon = withDefaults(List, "ListIcon");
export const TableIcon = withDefaults(Table, "TableIcon");
export const PageIcon = withDefaults(FileText, "PageIcon");
export const PieChartIcon = withDefaults(PieChart, "PieChartIcon");
export const BoxCubeIcon = withDefaults(Boxes, "BoxCubeIcon");
export const PlugInIcon = withDefaults(Plug, "PlugInIcon");
export const DocsIcon = withDefaults(BookOpen, "DocsIcon");
export const MailIcon = withDefaults(Mail, "MailIcon");
export const HorizontaLDots = withDefaults(MoreHorizontal, "HorizontaLDots");
export const ChatIcon = withDefaults(MessageSquare, "ChatIcon");
export const MoreDotIcon = withDefaults(MoreVertical, "MoreDotIcon");
export const BellIcon = withDefaults(Bell, "BellIcon");
