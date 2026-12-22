import type { ElementType } from 'react';
import { SpotlightIcon } from '@/components/game-icons/spotlight-icon';
import { TheImpostorIcon } from '@/components/game-icons/the-impostor-icon';
import { TruthOrConnoisseurIcon } from '@/components/game-icons/truth-or-connoisseur-icon';
import { LightningRoundIcon } from '@/components/game-icons/lightning-round-icon';
import { MysteryPortraitIcon } from '@/components/game-icons/mystery-portrait-icon';
import { AgainstTimeIcon } from '@/components/game-icons/against-time-icon';
import { TheMasqueradeIcon } from '@/components/game-icons/the-masquerade-icon';
import { LinkUpIcon } from '@/components/game-icons/link-up-icon';
import { TheHeistIcon } from '@/components/game-icons/the-heist-icon';

export const GAME_ICONS: Record<string, ElementType> = {
  spotlight: SpotlightIcon, 'the-impostor': TheImpostorIcon, 'truth-or-connoisseur': TruthOrConnoisseurIcon,
  'lightning-round': LightningRoundIcon, 'mystery-portrait': MysteryPortraitIcon, 'against-time': AgainstTimeIcon,
  'the-masquerade': TheMasqueradeIcon, 'link-up': LinkUpIcon, 'the-heist': TheHeistIcon,
};
