/**
 * The app's one icon family: Phosphor. Duotone for icons that stand for something (menu, cards,
 * empty states) and bold for small controls (arrows, ticks, close). The export names are the ones
 * the screens already use.
 */
import {
  AirplaneTiltIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ArrowUUpLeftIcon,
  ArrowUpIcon,
  ArrowsClockwiseIcon,
  BellIcon,
  BookIcon,
  BookOpenIcon,
  BooksIcon,
  BriefcaseIcon,
  BuildingsIcon,
  BusIcon,
  CalendarCheckIcon,
  CalendarDotsIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ChartBarIcon,
  ChatCircleTextIcon,
  CheckIcon,
  CheckCircleIcon,
  CheckSquareIcon,
  CircleIcon,
  ClipboardTextIcon,
  ClockIcon,
  CoinsIcon,
  ConfettiIcon,
  CreditCardIcon,
  CurrencyInrIcon,
  DownloadSimpleIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon,
  FileTextIcon,
  FlaskIcon,
  GearSixIcon,
  GraduationCapIcon,
  HouseIcon,
  InfoIcon,
  LifebuoyIcon,
  ListIcon,
  ListChecksIcon,
  ListDashesIcon,
  LockIcon,
  MagnifyingGlassIcon,
  MedalIcon,
  MegaphoneIcon,
  MinusIcon,
  MinusCircleIcon,
  NotePencilIcon,
  PaperclipIcon,
  PathIcon,
  PencilSimpleIcon,
  PrinterIcon,
  PulseIcon,
  RepeatIcon,
  RocketLaunchIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  TrafficConeIcon,
  TrayIcon,
  TrophyIcon,
  TruckIcon,
  UploadSimpleIcon,
  UserPlusIcon,
  UsersThreeIcon,
  WarningIcon,
  WarningCircleIcon,
  XIcon,
  XCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon, IconProps } from "@phosphor-icons/react";

export type LucideProps = IconProps & { strokeWidth?: number | string };
export type LucideIcon = (props: LucideProps) => React.JSX.Element;

function make(Glyph: PhosphorIcon, base: IconProps["weight"] = "duotone"): LucideIcon {
  // strokeWidth belonged to the old line icons; Phosphor uses weights instead.
  return function AppIcon({ strokeWidth: _unused, size = 24, weight, ...props }) {
    return (
      <Glyph
        aria-hidden={props["aria-label"] ? undefined : true}
        size={size}
        weight={weight ?? base}
        {...props}
      />
    );
  };
}

export const Activity = make(PulseIcon);
export const AlertCircle = make(WarningCircleIcon);
export const AlertTriangle = make(WarningIcon);
export const Archive = make(ArchiveIcon);
export const ArrowDown = make(ArrowDownIcon, "bold");
export const ArrowLeft = make(ArrowLeftIcon, "bold");
export const ArrowRight = make(ArrowRightIcon, "bold");
export const ArrowUp = make(ArrowUpIcon, "bold");
export const Award = make(MedalIcon);
export const BarChart3 = make(ChartBarIcon);
export const Bell = make(BellIcon);
export const BookOpen = make(BookOpenIcon);
export const BookText = make(BookIcon);
export const Briefcase = make(BriefcaseIcon);
export const Building2 = make(BuildingsIcon);
export const Bus = make(BusIcon);
export const CalendarCheck = make(CalendarCheckIcon);
export const CalendarDays = make(CalendarDotsIcon);
export const ChartColumn = make(ChartBarIcon);
export const Check = make(CheckIcon, "bold");
export const CheckCircle2 = make(CheckCircleIcon);
export const CheckSquare = make(CheckSquareIcon);
export const ChevronDown = make(CaretDownIcon, "bold");
export const ChevronLeft = make(CaretLeftIcon, "bold");
export const ChevronRight = make(CaretRightIcon, "bold");
export const Circle = make(CircleIcon);
export const ClipboardCheck = make(ClipboardTextIcon);
export const ClipboardList = make(ListDashesIcon);
export const Clock = make(ClockIcon);
export const Coins = make(CoinsIcon);
export const Construction = make(TrafficConeIcon);
export const CreditCard = make(CreditCardIcon);
export const Download = make(DownloadSimpleIcon, "bold");
export const ExternalLink = make(ArrowSquareOutIcon, "bold");
export const Eye = make(EyeIcon);
export const EyeOff = make(EyeSlashIcon);
export const FileEdit = make(NotePencilIcon);
export const FileText = make(FileTextIcon);
export const FlaskConical = make(FlaskIcon);
export const GraduationCap = make(GraduationCapIcon);
export const House = make(HouseIcon);
export const Inbox = make(TrayIcon);
export const IndianRupee = make(CurrencyInrIcon, "bold");
export const Info = make(InfoIcon);
export const LayoutDashboard = make(SquaresFourIcon);
export const Library = make(BooksIcon);
export const LifeBuoy = make(LifebuoyIcon);
export const ListChecks = make(ListChecksIcon);
export const Lock = make(LockIcon);
export const LogOut = make(SignOutIcon);
export const Mail = make(EnvelopeIcon);
export const Megaphone = make(MegaphoneIcon);
export const Menu = make(ListIcon, "bold");
export const MessageSquare = make(ChatCircleTextIcon);
export const Minus = make(MinusIcon, "bold");
export const MinusCircle = make(MinusCircleIcon);
export const Paperclip = make(PaperclipIcon, "bold");
export const PartyPopper = make(ConfettiIcon);
export const Pencil = make(PencilSimpleIcon);
export const Plane = make(AirplaneTiltIcon);
export const Printer = make(PrinterIcon);
export const RefreshCw = make(ArrowsClockwiseIcon, "bold");
export const Repeat = make(RepeatIcon, "bold");
export const Rocket = make(RocketLaunchIcon);
export const Route = make(PathIcon);
export const Search = make(MagnifyingGlassIcon, "bold");
export const Settings = make(GearSixIcon);
export const ShieldCheck = make(ShieldCheckIcon);
export const SlidersHorizontal = make(SlidersHorizontalIcon);
export const Trophy = make(TrophyIcon);
export const Truck = make(TruckIcon);
export const Undo2 = make(ArrowUUpLeftIcon, "bold");
export const Upload = make(UploadSimpleIcon, "bold");
export const UserPlus = make(UserPlusIcon);
export const Users = make(UsersThreeIcon);
export const X = make(XIcon, "bold");
export const XCircle = make(XCircleIcon);
