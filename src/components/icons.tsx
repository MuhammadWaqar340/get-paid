/**
 * Phosphor Icons, Light weight (MIT).
 */
import {
  AddressBook,
  ArrowCounterClockwise,
  Bell,
  CaretDown,
  CaretLeft,
  CaretRight,
  Cards,
  ChatCircleText,
  Check,
  Clock,
  Copy,
  CrownSimple,
  EnvelopeSimple,
  FileText,
  Globe,
  HourglassMedium,
  LockSimple,
  MagnifyingGlass,
  Palette,
  PaperPlaneTilt,
  PencilSimple,
  Question,
  Plus,
  SealCheck,
  ShareNetwork,
  ShieldCheck,
  SlidersHorizontal,
  Trash,
  User,
  UsersThree,
  WarningCircle,
  WhatsappLogo,
  X,
  SignOut,
  UserCircle,
} from 'phosphor-react-native';

import { View } from 'react-native';

import type { Channel } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';

const ICONS = {
  due: HourglassMedium,
  overdue: WarningCircle,
  paid: SealCheck,
  send: PaperPlaneTilt,
  whatsapp: WhatsappLogo,
  email: EnvelopeSimple,
  sms: ChatCircleText,
  other: ShareNetwork,
  add: Plus,
  board: Cards,
  clients: UsersThree,
  settings: SlidersHorizontal,
  pro: CrownSimple,
  search: MagnifyingGlass,
  close: X,
  chevron: CaretRight,
  chevronDown: CaretDown,
  back: CaretLeft,
  bell: Bell,
  privacy: ShieldCheck,
  account: UserCircle,
  lock: LockSimple,
  signOut: SignOut,
  delete: Trash,
  edit: PencilSimple,
  snooze: Clock,
  contacts: AddressBook,
  copy: Copy,
  check: Check,
  user: User,
  palette: Palette,
  undo: ArrowCounterClockwise,
  help: Question,
  web: Globe,
  terms: FileText,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 24,
  color,
  accessibilityLabel,
}: {
  name: IconName;
  size?: number;
  color?: string;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const Cmp = ICONS[name];
  return (
    <View
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}>
      <Cmp size={size} color={color ?? c.ink} weight="light" />
    </View>
  );
}

export const channelIcon = (ch: Channel): IconName => ch;
