import type { NotationMode } from '../types';
import { formatMathText } from '../utils/notation';

interface MathTextProps {
  text: string;
  notation: NotationMode;
  className?: string;
}

export function MathText({ text, notation, className = '' }: MathTextProps) {
  return <span className={className}>{formatMathText(text, notation)}</span>;
}
