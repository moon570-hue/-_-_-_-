import type { NotationMode } from '../types';
import type { ExampleVisualSpec } from '../data/lesson1MajorExamples';
import { formatMathText } from './notation';

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildExampleSvgDataUrl(
  visual: ExampleVisualSpec,
  topicBadge: string,
  numericalCue: string,
  notation: NotationMode
): string {
  const safeBadge = escXml(formatMathText(topicBadge, notation));
  const safeCue = escXml(formatMathText(numericalCue, notation));

  let body = '';

  if (visual.kind === 'place-value-slots') {
    const labels = ['ألوف', 'مئات', 'عشرات', 'آحاد'];
    const colors = [
      { bg: '#eff6ff', border: '#93c5fd', text: '#1e3a8a' },
      { bg: '#ecfdf5', border: '#6ee7b7', text: '#065f46' },
      { bg: '#fff7ed', border: '#fdba74', text: '#9a3412' },
      { bg: '#f5f3ff', border: '#c4b5fd', text: '#5b21b6' },
    ];
    const cards = visual.digits
      .map((digit, idx) => {
        const x = 22 + idx * 91;
        const c = colors[idx];
        const isHi = idx === visual.highlightIndex;
        const displayDigit = escXml(digit === '' ? '—' : formatMathText(digit, notation));
        return `
          <rect x="${x}" y="76" width="83" height="114" rx="12" fill="${c.bg}" stroke="${isHi ? '#2563eb' : c.border}" stroke-width="${isHi ? '3' : '1.6'}" />
          <text x="${x + 41.5}" y="102" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="${c.text}">${labels[idx]}</text>
          <text x="${x + 41.5}" y="152" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="800" fill="${digit === '' ? '#94a3b8' : c.text}">${displayDigit}</text>
          ${isHi ? `<rect x="${x + 19.5}" y="168" width="44" height="7" rx="3.5" fill="#2563eb" />` : ''}
        `;
      })
      .join('');
    const caption = escXml(formatMathText(visual.caption, notation));
    body = `
      ${cards}
      <text x="200" y="218" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#334155">${caption}</text>
    `;
  } else if (visual.kind === 'compare-bars') {
    const rows = visual.items.slice(0, 3);
    const startY = rows.length === 3 ? 68 : 88;
    const bars = rows
      .map((item, idx) => {
        const y = startY + idx * 44;
        const barWidth = Math.max(54, Math.round(item.ratio * 210));
        const val = escXml(formatMathText(item.valueText, notation));
        const lbl = escXml(formatMathText(item.label, notation));
        return `
          <rect x="20" y="${y}" width="360" height="34" rx="9" fill="${item.highlight ? '#fffbeb' : '#ffffff'}" stroke="${item.highlight ? '#f59e0b' : '#cbd5e1'}" stroke-width="1.5" />
          <rect x="28" y="${y + 6}" width="${barWidth}" height="22" rx="6" fill="${item.highlight ? '#f59e0b' : '#94a3b8'}" fill-opacity="${item.highlight ? '0.88' : '0.45'}" />
          <text x="260" y="${y + 22}" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="#0f172a">${val}</text>
          <text x="368" y="${y + 21}" text-anchor="end" font-family="sans-serif" font-size="12" font-weight="700" fill="#475569">${lbl}</text>
        `;
      })
      .join('');
    const note = escXml(formatMathText(`${visual.relation}  ${visual.note}`, notation));
    body = `
      ${bars}
      <text x="200" y="224" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#92400e">${note}</text>
    `;
  } else if (visual.kind === 'rounding-line') {
    const targetX = visual.roundedTo === 'high' ? 326 : 74;
    const exactX = visual.roundedTo === 'high' ? 236 : 164;
    const low = escXml(formatMathText(visual.lowLabel, notation));
    const exact = escXml(formatMathText(visual.exactLabel, notation));
    const high = escXml(formatMathText(visual.highLabel, notation));
    const note = escXml(formatMathText(visual.checkDigitNote, notation));
    body = `
      <rect x="20" y="72" width="360" height="126" rx="14" fill="#ffffff" stroke="#99f6e4" stroke-width="1.6" />
      <line x1="52" y1="142" x2="348" y2="142" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round" />
      <path d="M ${exactX} 128 Q ${(exactX + targetX) / 2} 84 ${targetX} 126" fill="none" stroke="#0d9488" stroke-width="3" stroke-dasharray="5 4" />
      <circle cx="74" cy="142" r="${visual.roundedTo === 'low' ? 9 : 6}" fill="${visual.roundedTo === 'low' ? '#0d9488' : '#94a3b8'}" />
      <circle cx="326" cy="142" r="${visual.roundedTo === 'high' ? 9 : 6}" fill="${visual.roundedTo === 'high' ? '#0d9488' : '#94a3b8'}" />
      <circle cx="${exactX}" cy="142" r="7.5" fill="#2563eb" />
      <text x="74" y="174" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="${visual.roundedTo === 'low' ? '#0f766e' : '#64748b'}">${low}</text>
      <text x="${exactX}" y="174" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="#1d4ed8">${exact}</text>
      <text x="326" y="174" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="${visual.roundedTo === 'high' ? '#0f766e' : '#64748b'}">${high}</text>
      <text x="${(exactX + targetX) / 2}" y="98" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="800" fill="#0f766e">≈</text>
      <text x="200" y="222" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#0f766e">${note}</text>
    `;
  } else if (visual.kind === 'reading-groups') {
    const lg = escXml(formatMathText(visual.leftGroup, notation));
    const rg = escXml(formatMathText(visual.rightGroup, notation));
    const ll = escXml(visual.leftLabel);
    const rl = escXml(visual.rightLabel);
    const spoken = escXml(formatMathText(`تُقرأ: «${visual.spoken}»`, notation));
    body = `
      <rect x="24" y="78" width="144" height="104" rx="14" fill="#eef2ff" stroke="#818cf8" stroke-width="1.8" />
      <text x="96" y="128" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="800" fill="#312e81">${lg}</text>
      <text x="96" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#4338ca">${ll}</text>
      <text x="188" y="136" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="800" fill="#4f46e5">,</text>
      <rect x="208" y="78" width="168" height="104" rx="14" fill="#ffffff" stroke="#94a3b8" stroke-width="1.8" />
      <text x="292" y="128" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="800" fill="#0f172a">${rg}</text>
      <text x="292" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#475569">${rl}</text>
      <text x="200" y="218" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#312e81">${spoken}</text>
    `;
  } else if (visual.kind === 'quantity-bundle') {
    const bundleCount = Math.max(0, Math.min(4, visual.bundlesOf10));
    const singleCount = Math.max(0, Math.min(9, visual.singles));
    const bundlesSvg = Array.from({ length: bundleCount })
      .map((_, bIdx) => {
        const bx = 34 + bIdx * 44;
        const cells = [0, 1]
          .map((col) =>
            [0, 1, 2, 3, 4]
              .map(
                (row) =>
                  `<rect x="${6 + col * 13}" y="${6 + row * 8}" width="8" height="5.5" rx="1.5" fill="#6d28d9" />`
              )
              .join('')
          )
          .join('');
        return `<g transform="translate(${bx}, 86)"><rect x="0" y="0" width="34" height="50" rx="6" fill="#ede9fe" stroke="#7c3aed" stroke-width="1.5" />${cells}</g>`;
      })
      .join('');
    const singlesSvg = Array.from({ length: singleCount })
      .map((_, sIdx) => {
        const cx = 40 + bundleCount * 44 + (sIdx % 4) * 18;
        const cy = 98 + Math.floor(sIdx / 4) * 20;
        return `<circle cx="${cx}" cy="${cy}" r="6" fill="#a78bfa" stroke="#5b21b6" stroke-width="1.4" />`;
      })
      .join('');
    const leftLbl = escXml(formatMathText(visual.leftLabel, notation));
    const rightLbl = escXml(formatMathText(visual.rightLabel, notation));
    const zeroStr = escXml(formatMathText('0', notation));
    const sumStr = escXml(formatMathText(visual.summary, notation));
    body = `
      <rect x="20" y="72" width="${visual.emptySlot ? 246 : 360}" height="120" rx="14" fill="#f5f3ff" stroke="#c4b5fd" stroke-width="1.6" />
      ${bundlesSvg}
      ${singlesSvg}
      <text x="${visual.emptySlot ? 143 : 200}" y="176" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#4c1d95">${leftLbl}</text>
      ${
        visual.emptySlot
          ? `<rect x="276" y="72" width="104" height="120" rx="14" fill="#ffffff" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="5 4" />
             <text x="328" y="130" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="800" fill="#64748b">${zeroStr}</text>
             <text x="328" y="176" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="700" fill="#475569">${rightLbl}</text>`
          : ''
      }
      <text x="200" y="220" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#5b21b6">${sumStr}</text>
    `;
  } else {
    const ll = escXml(formatMathText(visual.leftLabel, notation));
    const rl = escXml(formatMathText(visual.rightLabel, notation));
    const sym = escXml(formatMathText(visual.centerSymbol, notation));
    const sumStr = escXml(formatMathText(visual.summary, notation));
    body = `
      <rect x="20" y="84" width="152" height="92" rx="12" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.8" />
      <text x="96" y="135" text-anchor="middle" font-family="sans-serif" font-size="13.5" font-weight="800" fill="#1e3a8a">${ll}</text>
      <text x="200" y="138" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="800" fill="#1d4ed8">${sym}</text>
      <rect x="228" y="84" width="152" height="92" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8" />
      <text x="304" y="135" text-anchor="middle" font-family="sans-serif" font-size="13.5" font-weight="800" fill="#0f172a">${rl}</text>
      <text x="200" y="214" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#334155">${sumStr}</text>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
    <rect width="400" height="300" fill="#f8fafc" />
    <rect x="10" y="10" width="380" height="280" rx="18" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5" />
    <rect x="110" y="22" width="180" height="30" rx="10" fill="#1e293b" />
    <text x="200" y="42" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#f8fafc">${safeBadge}</text>
    ${body}
    <rect x="34" y="242" width="332" height="34" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2" />
    <text x="200" y="264" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="800" fill="#1e3a8a">${safeCue}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
