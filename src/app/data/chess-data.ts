export type ChessPieceCode = 'Q' | 'R' | 'B' | 'N' | 'P' | 'K';

export interface PieceSpec {
  code: ChessPieceCode;
  name: string;
  symbol: string;
  count: number;
  classical: number | null;
  cp: number | null; // null = Pawn (N/A), 0 = King (Exempt)
  range: string;
  minRoll: number | null;
  maxRoll: number | null;
  captureRule: string;
  exempt: boolean;
}

export interface ChessScenario {
  id: string;
  shortLabel: string;
  category: string;
  title: string;
  fen: string;
  highlights: Record<string, 'attack' | 'target' | 'safe' | 'alert'>;
  attackerLabel?: string;
  attackerRoll?: number;
  attackerCP?: number;
  defenderLabel?: string;
  defenderRoll?: number;
  defenderCP?: number;
  verdict: string;
  summary: string;
  oddsNote: string;
  hasStep2?: boolean;
  step2Fen?: string;
  step2Highlights?: Record<string, 'attack' | 'target' | 'safe' | 'alert'>;
  step2Summary?: string;
}

export interface EvMatchupRow {
  label: string;
  attacker: ChessPieceCode;
  defender: ChessPieceCode;
  undefendedEv: number;
  guardedEv: number;
  sd: number;
  swing: number;
}

export interface SiegePairConfig {
  id: string;
  label: string;
  strong: ChessPieceCode;
  weak: ChessPieceCode;
  target: ChessPieceCode;
}

export interface ChessFaq {
  question: string;
  answer: string;
}

export const UNICODE_PIECES: Record<string, string> = {
  K: '♚',
  Q: '♛',
  R: '♜',
  B: '♝',
  N: '♞',
  P: '♟',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

export const DIE_GLYPHS: readonly string[] = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export const PIECE_SPECS: readonly PieceSpec[] = [
  {
    code: 'Q',
    name: 'Queen',
    symbol: '♛',
    count: 1,
    classical: 9,
    cp: 4,
    range: '5–10',
    minRoll: 5,
    maxRoll: 10,
    captureRule: 'Dice vs. Q/R/B/N · Auto vs. Pawn',
    exempt: false,
  },
  {
    code: 'R',
    name: 'Rook',
    symbol: '♜',
    count: 2,
    classical: 5,
    cp: 3,
    range: '4–9',
    minRoll: 4,
    maxRoll: 9,
    captureRule: 'Dice vs. Q/R/B/N · Auto vs. Pawn',
    exempt: false,
  },
  {
    code: 'B',
    name: 'Bishop',
    symbol: '♝',
    count: 2,
    classical: 3,
    cp: 2,
    range: '3–8',
    minRoll: 3,
    maxRoll: 8,
    captureRule: 'Dice vs. Q/R/B/N · Auto vs. Pawn',
    exempt: false,
  },
  {
    code: 'N',
    name: 'Knight',
    symbol: '♞',
    count: 2,
    classical: 3,
    cp: 2,
    range: '3–8',
    minRoll: 3,
    maxRoll: 8,
    captureRule: 'Dice vs. Q/R/B/N · Auto vs. Pawn',
    exempt: false,
  },
  {
    code: 'P',
    name: 'Pawn',
    symbol: '♟',
    count: 8,
    classical: 1,
    cp: null,
    range: '—',
    minRoll: null,
    maxRoll: null,
    captureRule: 'Always automatic (attack & defend)',
    exempt: true,
  },
  {
    code: 'K',
    name: 'King',
    symbol: '♚',
    count: 1,
    classical: null,
    cp: 0,
    range: '—',
    minRoll: null,
    maxRoll: null,
    captureRule: 'Always automatic · Checkmate ends game',
    exempt: true,
  },
];

export const PIECE_VALUE_MAP: Record<ChessPieceCode, number> = {
  Q: 9,
  R: 5,
  B: 3,
  N: 3,
  P: 1,
  K: 0,
};

export const PIECE_CP_MAP: Record<ChessPieceCode, number | null> = {
  Q: 4,
  R: 3,
  B: 2,
  N: 2,
  P: null,
  K: 0,
};

export const PIECE_NAME_MAP: Record<ChessPieceCode, string> = {
  Q: 'Queen',
  R: 'Rook',
  B: 'Bishop',
  N: 'Knight',
  P: 'Pawn',
  K: 'King',
};

export function getExactCombatOdds(att: ChessPieceCode, def: ChessPieceCode): {
  prob: number;
  pctLabel: string;
  fraction: string;
  avgRolls: string;
  isAuto: boolean;
} {
  if (att === 'P' || att === 'K' || def === 'P' || def === 'K') {
    return {
      prob: 1,
      pctLabel: '100% Auto',
      fraction: '1/1',
      avgRolls: '0 dice',
      isAuto: true,
    };
  }
  const attCp = PIECE_CP_MAP[att] ?? 0;
  const defCp = PIECE_CP_MAP[def] ?? 0;
  const diff = attCp - defCp;
  if (diff === 0) {
    return {prob: 0.5, pctLabel: '50.00%', fraction: '15/30', avgRolls: '1.200 avg rolls', isAuto: false};
  }
  if (diff === 1) {
    return {prob: 21 / 31, pctLabel: '67.74%', fraction: '21/31', avgRolls: '1.161 avg rolls', isAuto: false};
  }
  if (diff === -1) {
    return {prob: 10 / 31, pctLabel: '32.26%', fraction: '10/31', avgRolls: '1.161 avg rolls', isAuto: false};
  }
  if (diff === 2) {
    return {prob: 13 / 16, pctLabel: '81.25%', fraction: '13/16', avgRolls: '1.125 avg rolls', isAuto: false};
  }
  return {prob: 3 / 16, pctLabel: '18.75%', fraction: '3/16', avgRolls: '1.125 avg rolls', isAuto: false};
}

export const CHESS_SCENARIOS: readonly ChessScenario[] = [
  {
    id: 'ex-a',
    shortLabel: 'Ex. A · N vs B',
    category: 'Official Rule 5',
    title: 'Example A: Knight vs. Bishop (Nxg4)',
    fen: 'r2q1rk1/ppp2ppp/2np4/4N3/2B1P1b1/8/PPP2PPP/R1BQ1RK1 w - - 0 9',
    highlights: {e5: 'attack', g4: 'target'},
    attackerLabel: 'White Knight (e5)',
    attackerRoll: 5,
    attackerCP: 2,
    defenderLabel: 'Black Bishop (g4)',
    defenderRoll: 3,
    defenderCP: 2,
    verdict: 'White Wins (7 vs 5)',
    summary: 'Both minor pieces carry 2 Combat Points. White rolls 5 (total 7) against Black’s 3 (total 5). Black’s Bishop is removed and the Knight occupies g4.',
    oddsNote: 'Equal CP (+0): 50.00% vs. 50.00% (15/30 resolved)',
  },
  {
    id: 'ex-b',
    shortLabel: 'Ex. B · R vs N',
    category: 'Official Rule 5',
    title: 'Example B: Rook vs. Knight (Rxd5)',
    fen: 'r4rk1/ppq2ppp/2p5/3n4/8/2N2Q2/PPP2PPP/R2R2K1 w - - 0 14',
    highlights: {d1: 'attack', d5: 'target'},
    attackerLabel: 'White Rook (d1)',
    attackerRoll: 2,
    attackerCP: 3,
    defenderLabel: 'Black Knight (d5)',
    defenderRoll: 6,
    defenderCP: 2,
    verdict: 'Black Wins — Upset (8 vs 5)',
    summary: 'White’s Rook holds a +1 CP edge (3 vs 2), yet rolls a 2 (total 5) while Black’s Knight rolls a 6 (total 8). White’s Rook is removed and the Knight holds d5.',
    oddsNote: '+1 CP edge: Rook 67.74% (21/31) vs. Knight 32.26% (10/31)',
  },
  {
    id: 'ex-c',
    shortLabel: 'Ex. C · Q vs R',
    category: 'Official Rule 5',
    title: 'Example C: Queen vs. Rook (Qxa7)',
    fen: '5rk1/r4pp1/7p/8/3Q4/2P5/PP3PPP/4R1K1 w - - 0 24',
    highlights: {d4: 'attack', a7: 'target'},
    attackerLabel: 'White Queen (d4)',
    attackerRoll: 1,
    attackerCP: 4,
    defenderLabel: 'Black Rook (a7)',
    defenderRoll: 6,
    defenderCP: 3,
    verdict: 'Black Wins — Giant Upset (9 vs 5)',
    summary: 'White’s Queen attacks the undefended Rook on a7. White rolls 1 (+4 = 5) while Black rolls 6 (+3 = 9). The Queen vanishes and the Rook survives on a7.',
    oddsNote: '+1 CP edge: Queen 67.74% (21/31) vs. Rook 32.26% (10/31)',
  },
  {
    id: 'sec-9',
    shortLabel: 'Sec. 9 · Check Defense',
    category: 'Special Defensive Turn',
    title: 'Section 9: Special Defensive Turn Under Check',
    fen: 'r5k1/pp3ppp/8/4B3/3q4/8/PP4PP/3RR1K1 w - - 0 22',
    highlights: {e5: 'attack', d4: 'target', g1: 'alert'},
    attackerLabel: 'White Bishop (e5)',
    attackerRoll: 1,
    attackerCP: 2,
    defenderLabel: 'Black Queen (d4)',
    defenderRoll: 5,
    defenderCP: 4,
    verdict: 'Step 1: Bxd4 Fails — Turn Continues!',
    summary: 'Black’s Queen on d4 checks White’s King on g1. White tries Bxd4 and loses (3 vs 9). White’s Bishop disappears, but because the King is still in check, Black cannot move yet.',
    oddsNote: 'Toggle Step 2 below to inspect White’s immediate extra defensive options.',
    hasStep2: true,
    step2Fen: 'r5k1/pp3ppp/8/8/3q4/8/PP4PP/3RR1K1 w - - 0 22',
    step2Highlights: {d4: 'target', g1: 'alert', f1: 'safe', h1: 'safe', e3: 'safe', d1: 'attack'},
    step2Summary: 'Step 2 (Special Defensive Turn Active): White immediately chooses a legal answer to check — escape to Kf1 or Kh1, block with Re3, or attempt a second dice duel with Rxd4 (32.26% kill).',
  },
  {
    id: 'sec-15',
    shortLabel: 'Sec. 15 · Absolute Pin',
    category: 'King-Safety Paradox',
    title: 'Paradox 1: The Absolute Pin Lock (Rule 15)',
    fen: '4q1k1/5ppp/8/8/4R3/8/5PPP/4K3 w - - 0 30',
    highlights: {e4: 'alert', e8: 'target', e1: 'attack'},
    verdict: 'Rxe8 is ILLEGAL',
    summary: 'In classical chess, Rxe8# is instant checkmate. Under Rule 15, ordinary captures must keep your King safe in BOTH win and lose outcomes. If White’s Rook loses the duel and vanishes, Ke1 stands exposed to Qe8.',
    oddsNote: 'Dual-outcome safety turns absolute pins into unbreakable locks for combat pieces.',
  },
  {
    id: 'sec-8',
    shortLabel: 'Sec. 8 · Square Clearing',
    category: 'Check Escape Paradox',
    title: 'Paradox 2: Square-Clearing Escape (Rule 8)',
    fen: '4k3/8/8/8/8/5q2/7P/6NK w - - 0 40',
    highlights: {f3: 'target', g1: 'safe', h1: 'alert'},
    verdict: 'Losing the Roll Unlocks Kg1',
    summary: 'Black’s Queen on f3 checks Kh1 while White’s own Knight blocks g1. Nxf3 is White’s only legal move. If the Knight loses and vanishes, g1 immediately opens up as a safe escape square on the Special Defensive Turn.',
    oddsNote: 'Knight vs. Queen: 18.75% capture win, or 81.25% square-clearing escape to Kg1.',
  },
  {
    id: 'sec-14',
    shortLabel: 'Sec. 14 · Promotion',
    category: 'Deterministic Anchor',
    title: 'Rule 14: Automatic Promotion Capture & Vulnerability',
    fen: 'r4rk1/1P3pp1/7p/8/8/8/5PPP/4R1K1 w - - 0 35',
    highlights: {b7: 'attack', a8: 'target', f8: 'alert'},
    verdict: 'bxa8=Q Automatic, Then Vulnerable',
    summary: 'White plays bxa8=Q: the Rook on a8 falls automatically BEFORE promotion with zero dice. The instant the Pawn becomes a Queen (4 CP), it loses Pawn immunity so Black’s Rf8 can challenge Rxa8 at 32.26%.',
    oddsNote: 'Promotion happens immediately after the deterministic Pawn capture completes.',
  },
  {
    id: 'opt-siege',
    shortLabel: 'Variant · 3-Piece Siege',
    category: 'No Lost Turn Rule',
    title: '3-Piece Siege With 100% Safe Fallback',
    fen: 'r5k1/pb3ppp/8/3q4/8/1BN5/P4PPP/3R2K1 w - - 0 20',
    highlights: {d5: 'target', c3: 'attack', b3: 'attack', d1: 'attack', f3: 'safe'},
    verdict: '55.28% Queen Kill + f3 Safety Net',
    summary: 'Black threatens Qxg2# via Bb7. Under Standard Rules, losing Rxd5 gets White mated, forcing passive f3. Under No Lost Turn, White fires Rxd5 → Nxd5 → Bxd5 (55.28% kill) and still plays f3 if all three miss.',
    oddsNote: 'Cumulative kill odds: 4,387 / 7,936 = 55.28% before falling back to f3.',
  },
  {
    id: 'opt-stale',
    shortLabel: 'Variant · Mid-Turn Stalemate',
    category: 'No Lost Turn Edge Case',
    title: 'Rare Quirk: Mid-Turn Stalemate',
    fen: '8/8/8/8/8/5kq1/6R1/7K w - - 0 60',
    highlights: {g2: 'attack', g3: 'target', h1: 'alert'},
    verdict: 'Immediate Mid-Turn Draw',
    summary: 'White attempts Rxg3+ against Black’s Queen. If White’s Rook loses and disappears, White retains the turn under No Lost Turn—leaving only Kh1, not in check, with g1, g2, and h2 all covered by Qg3.',
    oddsNote: 'Not in check with zero legal moves remaining yields an instant mid-turn stalemate.',
  },
];

export const EV_MATCHUPS: readonly EvMatchupRow[] = [
  {label: 'Queen → Minor (N/B)', attacker: 'Q', defender: 'N', undefendedEv: 0.75, guardedEv: -6.56, sd: 4.68, swing: 12},
  {label: 'Queen → Rook', attacker: 'Q', defender: 'R', undefendedEv: 0.48, guardedEv: -5.61, sd: 6.54, swing: 14},
  {label: 'Rook → Minor (N/B)', attacker: 'R', defender: 'N', undefendedEv: 0.42, guardedEv: -2.97, sd: 3.74, swing: 8},
  {label: 'Minor → Minor (N/B)', attacker: 'N', defender: 'N', undefendedEv: 0.0, guardedEv: -1.5, sd: 3.0, swing: 6},
  {label: 'Queen → Queen', attacker: 'Q', defender: 'Q', undefendedEv: 0.0, guardedEv: -4.5, sd: 9.0, swing: 18},
  {label: 'Minor → Rook', attacker: 'N', defender: 'R', undefendedEv: -0.42, guardedEv: -1.39, sd: 3.74, swing: 8},
  {label: 'Rook → Queen', attacker: 'R', defender: 'Q', undefendedEv: -0.48, guardedEv: -2.1, sd: 6.54, swing: 14},
  {label: 'Minor → Queen', attacker: 'N', defender: 'Q', undefendedEv: -0.75, guardedEv: -1.31, sd: 4.68, swing: 12},
];

export const SIEGE_PAIRS: readonly SiegePairConfig[] = [
  {id: 'QN_R', label: 'Queen + Minor vs. Rook', strong: 'Q', weak: 'N', target: 'R'},
  {id: 'QN_Q', label: 'Queen + Minor vs. Queen', strong: 'Q', weak: 'N', target: 'Q'},
  {id: 'QR_Q', label: 'Queen + Rook vs. Queen', strong: 'Q', weak: 'R', target: 'Q'},
  {id: 'RN_Q', label: 'Rook + Minor vs. Queen', strong: 'R', weak: 'N', target: 'Q'},
  {id: 'RN_R', label: 'Rook + Minor vs. Rook', strong: 'R', weak: 'N', target: 'R'},
];

export const QUEEN_SIEGE_ODDS: readonly {label: string; pct: number; fraction: string}[] = [
  {label: '1 Minor (N or B)', pct: 18.75, fraction: '3/16'},
  {label: '1 Rook', pct: 32.26, fraction: '10/31'},
  {label: '2 Minors (N + B)', pct: 33.98, fraction: '87/256'},
  {label: 'Rook + 1 Minor', pct: 44.96, fraction: '223/496'},
  {label: 'Rook + 2 Minors', pct: 55.28, fraction: '4,387/7,936'},
  {label: 'Queen + Rook', pct: 66.13, fraction: '41/62'},
];

export const ROLL_DISTRIBUTION = [
  {rolls: '1 Roll', d0: 83.33, d1: 86.11, d2: 88.89},
  {rolls: '2 Rolls', d0: 13.89, d1: 11.96, d2: 9.88},
  {rolls: '3 Rolls', d0: 2.31, d1: 1.66, d2: 1.10},
  {rolls: '4+ Rolls', d0: 0.46, d1: 0.27, d2: 0.14},
] as const;

export const QUICK_START_STEPS: readonly string[] = [
  'Set up the board normally with a light square in each player’s bottom-right corner.',
  'White always moves first.',
  'Move every piece according to traditional chess rules.',
  'Pawns capture automatically (both attacking and defending), with zero dice.',
  'Kings capture unprotected pieces automatically, with zero dice.',
  'When N, B, R, or Q attempts to capture N, B, R, or Q, each player rolls 1d6.',
  'Add Combat Points: Knight / Bishop = 2 · Rook = 3 · Queen = 4.',
  'The highest Combat Total (Die Roll + Combat Points) wins the battle.',
  'Reroll tied totals immediately until one player rolls higher.',
  'Remove the losing piece (winning attacker takes square; winning defender holds square).',
  'Check and checkmate apply; ordinary captures must keep your King safe in both outcomes.',
  'A failed defensive capture while in check grants another immediate legal defensive move.',
  'Win by checkmating the opposing King.',
];

export const CHESS_FAQS: readonly ChessFaq[] = [
  {
    question: 'Can a Queen lose to a Knight?',
    answer: 'Yes. With 4 Combat Points vs. 2, the Queen wins 81.25% (13/16) of resolved battles while the Knight wins 18.75% (3/16) through the dice.',
  },
  {
    question: 'Can a Rook beat a Queen?',
    answer: 'Yes. A Rook holds a 32.26% (10/31, rounded to 32.3% in Rule 17) chance of defeating a Queen in single combat.',
  },
  {
    question: 'Can two Queens fight?',
    answer: 'Yes. Both carry 4 Combat Points, giving each Queen an exact 50.00% chance to win.',
  },
  {
    question: 'Do Pawns roll dice?',
    answer: 'No. Pawns always use traditional automatic chess capture rules—both when attacking and when defending.',
  },
  {
    question: 'Does the King roll dice?',
    answer: 'No. The King is completely exempt from dice combat (0 Combat Points — exempt).',
  },
  {
    question: 'Can the King capture a Queen?',
    answer: 'Yes, automatically and without dice, provided the capture is legal and the destination square is unattacked and safe.',
  },
  {
    question: 'Can a Pawn capture a Queen?',
    answer: 'Yes, automatically, using normal diagonal Pawn capture movement with zero dice rolled.',
  },
  {
    question: 'Can a Queen capture a Pawn?',
    answer: 'Yes, automatically, using normal Queen movement with zero dice rolled.',
  },
  {
    question: 'Does check require a dice roll?',
    answer: 'No. Check follows traditional chess attack lines regardless of Combat Points.',
  },
  {
    question: 'Can a player lose a piece trying to save the King and still play again?',
    answer: 'Yes. Section 8’s Special Defensive Turn grants another immediate legal defensive move after a failed combat capture during check.',
  },
  {
    question: 'Can the King be captured?',
    answer: 'No. Checkmate ends the game; the King is never physically captured or removed from the board.',
  },
];

export function computeSiegeMetrics(pair: SiegePairConfig, order: 'strongest' | 'weakest') {
  const first = order === 'strongest' ? pair.strong : pair.weak;
  const second = order === 'strongest' ? pair.weak : pair.strong;
  const p1 = getExactCombatOdds(first, pair.target).prob;
  const p2 = getExactCombatOdds(second, pair.target).prob;
  const v1 = PIECE_VALUE_MAP[first];
  const v2 = PIECE_VALUE_MAP[second];
  const vt = PIECE_VALUE_MAP[pair.target];

  const killProb = 1 - (1 - p1) * (1 - p2);
  const ev = killProb * vt - (1 - p1) * v1 - (1 - p1) * (1 - p2) * v2;

  const pStrong = getExactCombatOdds(pair.strong, pair.target).prob;
  const pWeak = getExactCombatOdds(pair.weak, pair.target).prob;
  const vStrong = PIECE_VALUE_MAP[pair.strong];
  const vWeak = PIECE_VALUE_MAP[pair.weak];

  const evStrongFirst = killProb * vt - (1 - pStrong) * vStrong - (1 - pStrong) * (1 - pWeak) * vWeak;
  const evWeakFirst = killProb * vt - (1 - pWeak) * vWeak - (1 - pWeak) * (1 - pStrong) * vStrong;
  const saved = evStrongFirst - evWeakFirst;

  return {
    first,
    second,
    killPct: killProb * 100,
    ev,
    evStrongFirst,
    evWeakFirst,
    saved,
  };
}
