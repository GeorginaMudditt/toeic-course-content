import type { ReactNode } from 'react'

export default function FoodIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill={plates[id] || '#f4f1ea'} />
      {drawings[id] || null}
    </svg>
  )
}

const plates: Record<string, string> = {
  cheese: '#fff6d8',
  fish: '#e7f4fb',
  bread: '#f8efe2',
  jam: '#fde8ea',
  parsley: '#e7f6e4',
  orange: '#fff1df',
  pork: '#fdecea',
  sugar: '#f7f4ef',
  juice: '#fff3e4',
  butter: '#fff8de',
  burger: '#f8efdf',
  banana: '#fff6d2',
  steak: '#f8eee8',
  rice: '#f7f4ee',
  'olive-oil': '#eef6df',
  coconut: '#f6f1e6',
  brownie: '#f6eee6',
  beer: '#fff6df',
  pear: '#eef8e4',
  mature: '#fff4d4',
  pizza: '#fff1e6',
  bacon: '#fdecea',
  tuna: '#e8f3f8',
  dates: '#f6efe4',
  coffee: '#f6efe8',
  garlic: '#f7f5ef',
  cherries: '#fde8ec',
  ginger: '#f8f0e2',
  figs: '#f6eaf2',
  vinegar: '#f8efe8',
  broth: '#f8f1e4',
  smoothie: '#fde8f1',
  soup: '#f8efe4',
  raisins: '#f6efe6',
  mushrooms: '#f6f0e8',
  courgette: '#e8f6e2',
  honey: '#fff6d8',
  milk: '#f7f8fb',
  nuts: '#f8f1e4',
  'spring-rolls': '#f8f3e6',
  lemon: '#fff8d4',
  raspberries: '#fde8ee',
  watermelon: '#e9f8e8',
  yoghurt: '#f7f5fb',
}

const drawings: Record<string, ReactNode> = {
  cheese: (
    <>
      <path d="M14 46 L34 16 L54 46 Z" fill="#f5c518" />
      <path d="M18 46 L34 22 L50 46" fill="#ffd84a" />
      <circle cx="32" cy="38" r="2.2" fill="#e2ae12" />
      <circle cx="40" cy="34" r="1.7" fill="#e2ae12" />
      <circle cx="38" cy="42" r="1.5" fill="#e2ae12" />
    </>
  ),
  fish: (
    <>
      <path d="M12 32c8-10 22-12 34-6 2 6 2 12 0 18-12 6-26 4-34-6z" fill="#5eb0e0" />
      <path d="M46 26l8-7v26l-8-7" fill="#3d94c9" />
      <circle cx="24" cy="31" r="1.7" fill="#16324a" />
    </>
  ),
  bread: (
    <>
      <path d="M12 36c0-10 8-16 20-16s20 6 20 16v10H12V36z" fill="#e2a45a" />
      <path d="M12 38h40v8a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6v-8z" fill="#f0c27a" />
      <path d="M24 28c2 4 2 8 0 12M32 26c2 5 2 10 0 14M40 28c2 4 2 8 0 12" stroke="#c4843a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  ),
  jam: (
    <>
      <rect x="22" y="16" width="20" height="6" rx="2" fill="#d4536a" />
      <path d="M20 22h24l-2 26a6 6 0 0 1-6 5H28a6 6 0 0 1-6-5L20 22z" fill="#f06b7d" />
      <path d="M24 30h16M25 36h14" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    </>
  ),
  parsley: (
    <>
      <path d="M32 50 V30" stroke="#3d8f45" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M32 34c-8-2-14-10-12-16 6 1 12 6 12 16z" fill="#4caf50" />
      <path d="M32 32c8-4 16-8 16-15-7 1-13 7-16 15z" fill="#67c56b" />
      <path d="M32 38c-10 0-16 6-14 12 7-1 12-5 14-12z" fill="#3d9a45" />
    </>
  ),
  orange: (
    <>
      <circle cx="32" cy="34" r="14" fill="#ff9f1c" />
      <path d="M32 20c2 4 2 6 0 8" stroke="#3d8f45" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M32 22c6-2 10-1 12 2" fill="#67c56b" />
    </>
  ),
  pork: (
    <>
      <path d="M16 28c0-6 8-10 18-8 8 1 14 6 14 12v10c0 6-8 10-18 8-10-2-14-8-14-14v-8z" fill="#f3b4a8" />
      <circle cx="24" cy="34" r="5" fill="#f7d2cb" stroke="#e3988c" strokeWidth="1.5" />
      <path d="M36 30h8M36 36h10M36 42h7" stroke="#e08b80" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  sugar: (
    <>
      <rect x="16" y="30" width="14" height="14" rx="2" fill="#fff" stroke="#e4dccd" strokeWidth="1.5" transform="rotate(-8 23 37)" />
      <rect x="32" y="26" width="14" height="14" rx="2" fill="#fff" stroke="#e4dccd" strokeWidth="1.5" transform="rotate(6 39 33)" />
    </>
  ),
  juice: (
    <>
      <path d="M22 20h16l-2 24a6 6 0 0 1-6 5h0a6 6 0 0 1-6-5L22 20z" fill="#ffb703" />
      <path d="M24 20h14l-1 10H25l-1-10z" fill="#ffd15c" />
      <path d="M40 16c6 2 8 8 4 12" stroke="#f4a261" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  butter: (
    <>
      <rect x="14" y="26" width="36" height="18" rx="3" fill="#ffe08a" />
      <path d="M14 32h36" stroke="#f0c84a" strokeWidth="1.5" />
      <rect x="18" y="22" width="22" height="6" rx="1.5" fill="#fff1b8" />
    </>
  ),
  burger: (
    <>
      <path d="M16 28c0-7 7-12 16-12s16 5 16 12H16z" fill="#e2a45a" />
      <rect x="16" y="28" width="32" height="4" fill="#67c56b" />
      <rect x="16" y="32" width="32" height="5" fill="#c4684a" />
      <rect x="16" y="37" width="32" height="3" fill="#ffe08a" />
      <path d="M16 40h32v4c0 4-6 8-16 8s-16-4-16-8v-4z" fill="#d9924a" />
    </>
  ),
  banana: (
    <>
      <path d="M18 40c2-14 12-24 28-24 0 8-2 16-8 24-8 8-16 8-20 0z" fill="#ffe14a" />
      <path d="M20 40c2-12 10-20 24-21" stroke="#f0c818" strokeWidth="2" fill="none" />
      <path d="M42 16c2-4 6-4 8-2" stroke="#8d6a2f" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  steak: (
    <>
      <path d="M14 34c0-8 10-16 24-14 10 1 14 8 12 16-2 8-12 14-24 12-10-1-12-8-12-14z" fill="#c4684a" />
      <path d="M22 30c6 2 10 2 16-2M24 38c6 1 10 0 14-3" stroke="#8d4030" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="26" r="4" fill="#f3d2c4" />
    </>
  ),
  rice: (
    <>
      <path d="M12 30h40l-4 16a8 8 0 0 1-8 6H24a8 8 0 0 1-8-6L12 30z" fill="#f7f4ee" stroke="#e4d8c4" strokeWidth="1.5" />
      <ellipse cx="32" cy="30" rx="20" ry="5" fill="#fff" stroke="#e4d8c4" strokeWidth="1.5" />
      <circle cx="26" cy="38" r="1.3" fill="#efe6d6" />
      <circle cx="34" cy="36" r="1.3" fill="#efe6d6" />
      <circle cx="38" cy="42" r="1.3" fill="#efe6d6" />
    </>
  ),
  'olive-oil': (
    <>
      <path d="M28 12h8v6l6 8v20a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8V26l6-8v-6z" fill="#d8e8a8" />
      <path d="M26 32h12v14a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6V32z" fill="#8fbf3f" />
      <rect x="28" y="12" width="8" height="4" rx="1" fill="#6a8f2a" />
    </>
  ),
  coconut: (
    <>
      <circle cx="32" cy="34" r="16" fill="#8d5a32" />
      <circle cx="32" cy="34" r="11" fill="#f3e6d4" />
      <circle cx="28" cy="32" r="1.4" fill="#5c3a22" />
      <circle cx="36" cy="32" r="1.4" fill="#5c3a22" />
      <circle cx="32" cy="38" r="1.4" fill="#5c3a22" />
    </>
  ),
  brownie: (
    <>
      <rect x="16" y="20" width="32" height="26" rx="4" fill="#5c3317" />
      <path d="M22 28c4 4 6 4 10 0M32 30c4 4 6 4 10 0M24 38c4 3 8 3 12 0" stroke="#3a2010" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </>
  ),
  beer: (
    <>
      <path d="M20 22h18v24a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8V22z" fill="#f5c518" />
      <path d="M20 22h18v6H20z" fill="#fff6d0" />
      <path d="M38 26h6a6 6 0 0 1 0 12h-6" fill="none" stroke="#e2ae12" strokeWidth="2.4" />
    </>
  ),
  pear: (
    <>
      <path d="M32 18c8 2 14 12 12 24a12 12 0 0 1-24 0c-1-12 4-22 12-24z" fill="#b6d96a" />
      <path d="M32 18c2-6 6-8 8-8" stroke="#6a8f2a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M34 12c4 0 6 2 8 2" fill="#67c56b" />
    </>
  ),
  mature: (
    <>
      <path d="M14 24h28l8 8v14H14V24z" fill="#f0b429" />
      <path d="M42 24l8 8h-8V24z" fill="#e09a12" />
      <circle cx="24" cy="36" r="2" fill="#d4920e" />
      <circle cx="34" cy="40" r="1.7" fill="#d4920e" />
      <circle cx="30" cy="32" r="1.4" fill="#d4920e" />
    </>
  ),
  pizza: (
    <>
      <path d="M32 12 L54 48 H10 Z" fill="#f5c518" />
      <path d="M32 18 L48 46 H16 Z" fill="#ffd84a" />
      <circle cx="30" cy="32" r="3" fill="#d4536a" />
      <circle cx="36" cy="40" r="2.6" fill="#d4536a" />
      <circle cx="26" cy="40" r="2.2" fill="#67c56b" />
    </>
  ),
  bacon: (
    <>
      <path d="M12 26c8 4 12-4 20 0s12-4 20 0v6c-8 4-12-4-20 0s-12 4-20 0v-6z" fill="#f3b4a8" />
      <path d="M12 26c8 4 12-4 20 0s12-4 20 0" stroke="#e07a72" strokeWidth="2" fill="none" />
      <path d="M12 38c8 4 12-4 20 0s12-4 20 0v6c-8 4-12-4-20 0s-12 4-20 0v-6z" fill="#f7c7c0" />
    </>
  ),
  tuna: (
    <>
      <rect x="16" y="20" width="32" height="28" rx="4" fill="#7eb6d6" />
      <rect x="20" y="16" width="24" height="6" rx="2" fill="#c5d5de" />
      <ellipse cx="32" cy="34" rx="8" ry="5" fill="#f7f4ee" />
      <path d="M26 34h12" stroke="#7eb6d6" strokeWidth="1.4" />
    </>
  ),
  dates: (
    <>
      <ellipse cx="22" cy="36" rx="8" ry="12" fill="#7a4b2e" transform="rotate(-12 22 36)" />
      <ellipse cx="34" cy="32" rx="8" ry="12" fill="#8d5a32" transform="rotate(8 34 32)" />
      <ellipse cx="44" cy="40" rx="7" ry="10" fill="#6b3e24" transform="rotate(16 44 40)" />
    </>
  ),
  coffee: (
    <>
      <path d="M16 26h26v16a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10V26z" fill="#fff" />
      <path d="M18 26h22v14a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8V26z" fill="#6b3e24" />
      <path d="M42 30h4a6 6 0 0 1 0 12h-4" fill="none" stroke="#d8c7b4" strokeWidth="2.4" />
      <path d="M24 16c0 4 4 4 4 8M32 14c0 4 4 4 4 8" stroke="#c4b5a4" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  ),
  garlic: (
    <>
      <path d="M32 50c-10 0-16-8-14-20 4-4 8-6 14-6s10 2 14 6c2 12-4 20-14 20z" fill="#f7f4ee" stroke="#e0d5c4" strokeWidth="1.4" />
      <path d="M32 24c-2 8-2 16 0 26M26 28c-1 8 0 16 4 22M38 28c1 8 0 16-4 22" stroke="#e4d8c4" strokeWidth="1.2" fill="none" />
      <path d="M32 24c2-8 2-12 0-14-2 2-2 6 0 14z" fill="#8d9a6a" />
    </>
  ),
  cherries: (
    <>
      <path d="M30 16c8 6 12 12 10 20M34 16c8 8 8 14 4 22" stroke="#3d8f45" strokeWidth="1.8" fill="none" />
      <circle cx="24" cy="40" r="9" fill="#e23b4a" />
      <circle cx="40" cy="42" r="9" fill="#c81d34" />
      <path d="M20 36c2-2 4-2 6 0" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.6" />
    </>
  ),
  ginger: (
    <>
      <path d="M18 36c0-8 6-12 12-10 2-6 8-8 12-4 6 0 10 6 8 12 4 2 6 8 2 12-4 6-10 8-16 6-6 4-14 2-18-4-2-4-2-8 0-12z" fill="#e2b07a" />
      <path d="M30 28c2 6 2 12-2 18" stroke="#c4925c" strokeWidth="1.4" fill="none" />
    </>
  ),
  figs: (
    <>
      <path d="M32 16c8 4 14 14 12 26a12 12 0 0 1-24 0c-2-12 4-22 12-26z" fill="#9b4d8a" />
      <path d="M26 42c2 4 10 4 12 0" stroke="#6d2f62" strokeWidth="1.4" fill="none" />
      <path d="M32 16c0-4 4-6 6-6" stroke="#3d8f45" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </>
  ),
  vinegar: (
    <>
      <path d="M28 12h8v8l4 6v18a8 8 0 0 1-8 8h0a8 8 0 0 1-8-8V26l4-6v-8z" fill="#f3e6d4" stroke="#e0c8a8" strokeWidth="1.2" />
      <path d="M26 34h12v10a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6V34z" fill="#8d3a3a" />
      <rect x="28" y="10" width="8" height="4" rx="1" fill="#6b3e24" />
    </>
  ),
  broth: (
    <>
      <path d="M10 30h44l-4 16a10 10 0 0 1-10 8H24a10 10 0 0 1-10-8L10 30z" fill="#f0c27a" />
      <ellipse cx="32" cy="30" rx="22" ry="6" fill="#ffe08a" />
      <path d="M24 18c0 4 2 4 2 8M32 16c0 4 2 4 2 8M40 18c0 4 2 4 2 8" stroke="#e2b15a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </>
  ),
  smoothie: (
    <>
      <path d="M22 18h18l-2 28a8 8 0 0 1-8 6h0a8 8 0 0 1-8-6L22 18z" fill="#f48fb1" />
      <path d="M24 18h16l-1 8H25l-1-8z" fill="#f7b6cc" />
      <path d="M42 14c6 4 6 12 2 16" stroke="#e23b4a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="30" cy="36" r="2" fill="#c81d34" />
    </>
  ),
  soup: (
    <>
      <path d="M12 28h40v6c0 12-8 20-20 20S12 46 12 34v-6z" fill="#e07a3d" />
      <ellipse cx="32" cy="28" rx="20" ry="6" fill="#f0a06a" />
      <circle cx="26" cy="38" r="3" fill="#f2c14e" />
      <circle cx="38" cy="40" r="2.4" fill="#67c56b" />
    </>
  ),
  raisins: (
    <>
      <ellipse cx="24" cy="30" rx="6" ry="8" fill="#6b3e24" transform="rotate(-20 24 30)" />
      <ellipse cx="36" cy="28" rx="6" ry="8" fill="#8d5a32" transform="rotate(16 36 28)" />
      <ellipse cx="30" cy="40" rx="6" ry="8" fill="#5c3317" transform="rotate(-8 30 40)" />
      <ellipse cx="42" cy="40" rx="5" ry="7" fill="#7a4b2e" transform="rotate(18 42 40)" />
    </>
  ),
  mushrooms: (
    <>
      <path d="M12 32c2-12 10-18 20-18s18 6 20 18H12z" fill="#c47a4a" />
      <rect x="28" y="32" width="8" height="16" rx="3" fill="#f3e6d4" />
      <circle cx="24" cy="28" r="2" fill="#f7f4ee" />
      <circle cx="36" cy="26" r="2.4" fill="#f7f4ee" />
      <circle cx="32" cy="30" r="1.5" fill="#f7f4ee" />
    </>
  ),
  courgette: (
    <>
      <path d="M18 40c2-16 8-24 14-24 8 0 12 10 14 24 0 6-6 10-14 10s-16-4-14-10z" fill="#7bc67e" />
      <path d="M30 16c2-6 8-8 10-6" stroke="#3d8f45" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M24 28c6 2 12 2 18-2M26 38c6 2 10 2 16-1" stroke="#4caf50" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </>
  ),
  honey: (
    <>
      <path d="M20 26h24l-2 18a8 8 0 0 1-8 6h-4a8 8 0 0 1-8-6L20 26z" fill="#f5c518" />
      <rect x="22" y="20" width="20" height="8" rx="2" fill="#e2ae12" />
      <path d="M32 44c4 4 4 8 0 10" stroke="#f5c518" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  milk: (
    <>
      <path d="M24 14h12l4 8v24a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6V22l4-8z" fill="#f7f8fb" stroke="#d5dbe8" strokeWidth="1.5" />
      <path d="M22 28h18v18a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4V28z" fill="#fff" />
    </>
  ),
  nuts: (
    <>
      <ellipse cx="26" cy="36" rx="10" ry="13" fill="#c4925c" transform="rotate(-16 26 36)" />
      <ellipse cx="40" cy="34" rx="9" ry="12" fill="#e2b07a" transform="rotate(14 40 34)" />
      <path d="M26 28c2 6 2 10 0 16" stroke="#a8743e" strokeWidth="1.2" fill="none" />
    </>
  ),
  'spring-rolls': (
    <>
      <rect x="12" y="22" width="40" height="10" rx="5" fill="#f0c27a" transform="rotate(-8 32 27)" />
      <rect x="12" y="36" width="40" height="10" rx="5" fill="#e2a45a" transform="rotate(6 32 41)" />
      <path d="M18 26h8M40 24h6" stroke="#c4843a" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  lemon: (
    <>
      <ellipse cx="32" cy="34" rx="16" ry="13" fill="#ffe14a" transform="rotate(-18 32 34)" />
      <path d="M18 30c-4 1-6 2-6 2M46 26c4-1 6-1 7 0" stroke="#f0c818" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  raspberries: (
    <>
      <circle cx="26" cy="28" r="5" fill="#e23b4a" />
      <circle cx="36" cy="28" r="5" fill="#c81d34" />
      <circle cx="22" cy="36" r="5" fill="#d4536a" />
      <circle cx="32" cy="36" r="5" fill="#e23b4a" />
      <circle cx="40" cy="36" r="5" fill="#c81d34" />
      <circle cx="28" cy="44" r="5" fill="#d4536a" />
      <circle cx="38" cy="44" r="5" fill="#e23b4a" />
      <path d="M32 16v8" stroke="#3d8f45" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  watermelon: (
    <>
      <path d="M12 36c0-12 9-20 20-20s20 8 20 20H12z" fill="#67c56b" />
      <path d="M14 36c1-10 8-16 18-16s17 6 18 16H14z" fill="#f25c78" />
      <path d="M16 36c1-8 7-14 16-14s15 6 16 14" fill="#ff8fa3" />
      <circle cx="26" cy="32" r="1.2" fill="#3a2010" />
      <circle cx="34" cy="30" r="1.2" fill="#3a2010" />
      <circle cx="40" cy="34" r="1.2" fill="#3a2010" />
    </>
  ),
  yoghurt: (
    <>
      <path d="M20 24h24l-2 24a6 6 0 0 1-6 5H28a6 6 0 0 1-6-5l-2-24z" fill="#f7f4ee" stroke="#e4d8c4" strokeWidth="1.2" />
      <rect x="18" y="20" width="28" height="6" rx="2" fill="#f48fb1" />
      <path d="M24 36c4 3 12 3 16 0" stroke="#f48fb1" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
}
