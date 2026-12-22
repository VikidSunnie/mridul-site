
'use client';

import React from 'react';
import Confetti from 'react-confetti';
import { useWindowSize } from '@react-hook/window-size';

export function WinnerConfetti() {
  const [width, height] = useWindowSize();
  return <Confetti width={width} height={height} recycle={false} numberOfPieces={500} tweenDuration={10000} />;
}
