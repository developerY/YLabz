import {ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, signal} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {
  CHESS_FAQS,
  CHESS_SCENARIOS,
  ChessPieceCode,
  ChessScenario,
  DIE_GLYPHS,
  EV_MATCHUPS,
  PIECE_CP_MAP,
  PIECE_NAME_MAP,
  PIECE_SPECS,
  PIECE_VALUE_MAP,
  QUEEN_SIEGE_ODDS,
  QUICK_START_STEPS,
  ROLL_DISTRIBUTION,
  SIEGE_PAIRS,
  UNICODE_PIECES,
  computeSiegeMetrics,
  getExactCombatOdds,
} from '../data/chess-data';

type ChessTab = 'infographic' | 'overview' | 'lab' | 'math' | 'strategy' | 'variant' | 'quickstart';
type ProtectionMode = 'undefended' | 'pawn' | 'combat';
type EvFilterMode = 'both' | 'undefended' | 'guarded';

interface BoardSquare {
  coord: string;
  rank: number;
  file: string;
  isLight: boolean;
  pieceSymbol: string;
  isWhitePiece: boolean;
  highlight: 'attack' | 'target' | 'safe' | 'alert' | null;
}

interface MatrixCell {
  highDie: number;
  lowDie: number;
  margin: number;
  outcome: 'win' | 'loss' | 'tie';
  label: string;
}

interface SimBattleEntry {
  id: number;
  text: string;
  isWin: boolean;
  isUpset: boolean;
}

@Component({
  selector: 'app-chess',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="w-full text-slate-900">
      <!-- Page Header & Hero -->
      <section class="max-w-7xl mx-auto px-6 lg:px-12 pt-10 pb-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <!-- Left Hero Copy -->
          <div class="lg:col-span-7 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-600">
                <span class="font-semibold text-sky-700">Y? Lab Z Game Design</span>
                <span aria-hidden="true">·</span>
                <span>Chess Variants</span>
                <span aria-hidden="true">·</span>
                <span>Official First Edition</span>
              </div>

              <h1 class="font-display-hero text-slate-900 tracking-tight text-balance">
                Dice-Battle Chess: When Even a Queen Can Fall to a Knight
              </h1>

              <p class="text-base text-slate-600 max-w-2xl leading-relaxed">
                Traditional chess meets bounded output randomness. Piece movement, Pawns, Kings, castling, en passant, and check stay classical, while captures between Knights, Bishops, Rooks, and Queens become transparent 2d6 duels.
              </p>

              <p class="text-sm italic text-slate-700 pt-1">
                “The strategy is yours. The battle is in the dice.”
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                (click)="setTab('infographic')"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer">
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">article</mat-icon>
                <span>View Official Infographic</span>
              </button>
              <button
                type="button"
                (click)="setTab('lab')"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-sky-700">casino</mat-icon>
                <span>Board Lab &amp; Simulator</span>
              </button>
              <a
                href="/assets/aistudio/dice_battle_chess_medium_article_infographic_0a312f63.html"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-sm font-semibold transition-colors whitespace-nowrap shrink-0">
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-sky-700">open_in_new</mat-icon>
                <span>Full Screen</span>
              </a>
            </div>
          </div>

          <!-- Right Featured Duel Snapshot -->
          <div class="lg:col-span-5 rounded-2xl bg-slate-900 text-white p-6 flex flex-col justify-between gap-5 border border-slate-800">
            <div class="flex items-center justify-between text-xs font-mono text-slate-300">
              <span>Featured Duel · Example C</span>
              <span class="text-sky-300 font-semibold">32.26% Upset</span>
            </div>

            <div class="grid grid-cols-3 items-center gap-3">
              <div class="rounded-xl bg-slate-800/90 border border-slate-700 p-4 text-center">
                <div class="text-4xl leading-none text-white mb-2">♛</div>
                <div class="text-xs font-semibold text-white">White Queen</div>
                <div class="text-[11px] font-mono text-slate-300 mt-0.5">4 Combat Pts</div>
                <div class="mt-3 pt-2 border-t border-slate-700">
                  <div class="text-2xl leading-none text-sky-300">⚀</div>
                  <div class="text-[11px] font-mono text-slate-300 mt-1 tabular-nums">Roll 1 + 4</div>
                  <div class="text-2xl font-bold text-white tabular-nums">5</div>
                </div>
              </div>

              <div class="text-center space-y-1.5">
                <div class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-600 text-white font-bold text-xs">
                  VS
                </div>
                <div class="text-[11px] font-mono text-slate-300">
                  +1 CP Edge<br />10/31 Upset
                </div>
              </div>

              <div class="rounded-xl bg-white text-slate-900 border border-sky-400 p-4 text-center">
                <div class="text-4xl leading-none text-slate-900 mb-2">♜</div>
                <div class="text-xs font-semibold text-slate-900">Black Rook</div>
                <div class="text-[11px] font-mono text-sky-700 mt-0.5">3 Combat Pts</div>
                <div class="mt-3 pt-2 border-t border-slate-200">
                  <div class="text-2xl leading-none text-sky-700">⚅</div>
                  <div class="text-[11px] font-mono text-slate-600 mt-1 tabular-nums">Roll 6 + 3</div>
                  <div class="text-2xl font-bold text-slate-900 tabular-nums">9</div>
                </div>
              </div>
            </div>

            <div class="rounded-xl bg-slate-800 border border-slate-700 px-4 py-2.5 text-xs text-slate-200 text-center">
              Black Rook survives on <strong class="text-white">a7</strong> — White Queen removed from the board.
            </div>
          </div>
        </div>

        <!-- 4-Column KPI Strip -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          <button
            type="button"
            (click)="setTab('math')"
            class="text-left rounded-2xl bg-white border border-slate-200 hover:border-sky-400 p-5 transition-colors cursor-pointer">
            <div class="text-xs text-slate-500 font-medium">Queen vs. Knight Upset</div>
            <div class="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-1">18.75%</div>
            <div class="text-xs text-slate-600 mt-1">3/16 resolved odds · Queen 81.25%</div>
          </button>

          <button
            type="button"
            (click)="setTab('overview')"
            class="text-left rounded-2xl bg-white border border-slate-200 hover:border-sky-400 p-5 transition-colors cursor-pointer">
            <div class="text-xs text-slate-500 font-medium">Deterministic Anchors</div>
            <div class="text-3xl font-bold text-sky-700 font-mono tabular-nums mt-1">56.25%</div>
            <div class="text-xs text-slate-600 mt-1">8 Pawns + 1 King never roll dice</div>
          </button>

          <button
            type="button"
            (click)="setTab('math')"
            class="text-left rounded-2xl bg-white border border-slate-200 hover:border-sky-400 p-5 transition-colors cursor-pointer">
            <div class="text-xs text-slate-500 font-medium">Avg. Rolls Per Duel</div>
            <div class="text-3xl font-bold text-slate-900 font-mono tabular-nums mt-1">1.16</div>
            <div class="text-xs text-slate-600 mt-1">Range 1.125–1.200 across tiers</div>
          </button>

          <button
            type="button"
            (click)="setTab('math')"
            class="text-left rounded-2xl bg-white border border-slate-200 hover:border-sky-400 p-5 transition-colors cursor-pointer">
            <div class="text-xs text-slate-500 font-medium">Full-Game Upset Odds</div>
            <div class="text-3xl font-bold text-sky-700 font-mono tabular-nums mt-1">86.10%</div>
            <div class="text-xs text-slate-600 mt-1">Avg. 1.67 upsets per match</div>
          </button>
        </div>

        <!-- Workspace Navigation Tabs -->
        <div class="mt-8 border-b border-slate-200 pb-4">
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            @for (tab of tabs; track tab.id) {
              <button
                type="button"
                (click)="setTab(tab.id)"
                [class]="activeTab() === tab.id
                  ? 'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer'
                  : 'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer'">
                <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">{{ tab.icon }}</mat-icon>
                <span>{{ tab.label }}</span>
              </button>
            }
          </div>
        </div>
      </section>

      <!-- Main Tab Content -->
      <section class="max-w-7xl mx-auto px-6 lg:px-12 pb-16">
        <!-- TAB 0: OFFICIAL INTERACTIVE INFOGRAPHIC -->
        @if (activeTab() === 'infographic') {
          <div class="space-y-4">
            <div class="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div>
                <div class="flex items-center gap-2 text-xs font-mono text-sky-700 font-semibold">
                  <span>OFFICIAL FIRST EDITION INFOGRAPHIC</span>
                  <span aria-hidden="true">·</span>
                  <span class="text-slate-500">INTERACTIVE CHARTS, 2d6 SIMULATOR &amp; MEDIUM KIT</span>
                </div>
                <h2 class="font-headline-sm text-slate-900 font-bold mt-0.5">
                  Dice-Battle Chess: Official Rules, Probabilities &amp; Strategy Infographic
                </h2>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="toggleInfographicHeight()"
                  class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap">
                  <mat-icon class="!text-[16px] !w-[16px] !h-[16px] text-sky-700">{{ infographicTall() ? 'unfold_less' : 'unfold_more' }}</mat-icon>
                  <span>{{ infographicTall() ? 'Standard Height' : 'Expanded Height' }}</span>
                </button>
                <a
                  href="/assets/aistudio/dice_battle_chess_medium_article_infographic_0a312f63.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap">
                  <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">open_in_new</mat-icon>
                  <span>Open Full Screen</span>
                </a>
              </div>
            </div>

            <div class="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
              <iframe
                src="/assets/aistudio/dice_battle_chess_medium_article_infographic_0a312f63.html"
                title="Dice-Battle Chess Official Rules, Probabilities and Strategy Infographic"
                loading="eager"
                [class]="infographicTall() ? 'w-full h-[1400px] border-0 bg-white block' : 'w-full h-[84vh] min-h-[780px] border-0 bg-white block'">
              </iframe>
            </div>
          </div>
        }

        <!-- TAB 1: OVERVIEW & RULES -->
        @if (activeTab() === 'overview') {
          <div class="space-y-8">
            <!-- Setup & Starting Army Split -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-4">
                <div>
                  <h2 class="font-headline-sm text-slate-900 font-bold">Equipment &amp; 30-Second Setup</h2>
                  <p class="text-sm text-slate-600 mt-1.5">No custom decks, tokens, or proprietary boards required.</p>
                  <ul class="mt-4 space-y-2.5 text-sm text-slate-700">
                    <li class="flex items-start gap-2.5">
                      <span class="font-mono text-sky-700 font-bold">01.</span>
                      <span>One standard <strong>8 × 8 chessboard</strong> (light square in each player’s bottom-right corner).</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                      <span class="font-mono text-sky-700 font-bold">02.</span>
                      <span>Standard 32-piece set (1K, 1Q, 2R, 2B, 2N, 8P per side; Queen starts on her own color).</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                      <span class="font-mono text-sky-700 font-bold">03.</span>
                      <span><strong>Two standard six-sided dice</strong> — differently colored dice keep rolls distinct.</span>
                    </li>
                    <li class="flex items-start gap-2.5">
                      <span class="font-mono text-sky-700 font-bold">04.</span>
                      <span><strong>White always moves first</strong> under standard chess movement rules.</span>
                    </li>
                  </ul>
                </div>
                <div class="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  <strong class="text-slate-900">Design Principle:</strong> Bounded output randomness lets players calculate transparent odds <em>after</em> committing to a capture instead of rolling dice to unlock movement.
                </div>
              </div>

              <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-5">
                <div>
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <h2 class="font-headline-sm text-slate-900 font-bold">Starting Army Structural Split (Per Side)</h2>
                    <span class="text-xs font-mono text-slate-600">9 Exempt · 7 Combat Pieces</span>
                  </div>
                  <p class="text-sm text-slate-600 mt-1">
                    Most individual pieces stay outside the dice system as positional anchors, while the seven combat pieces carry nearly four-fifths of non-King fighting value.
                  </p>
                </div>

                <div class="space-y-5">
                  <div>
                    <div class="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <span>By Piece Count (16 Total Pieces)</span>
                      <span class="font-mono tabular-nums text-slate-900 font-semibold">56.25% Calm · 43.75% Combat</span>
                    </div>
                    <div class="w-full h-8 rounded-xl overflow-hidden flex border border-slate-200 font-mono text-xs font-semibold tabular-nums">
                      <div class="bg-slate-900 text-white flex items-center justify-center" style="width: 56.25%">
                        9 Pawns &amp; King (56.25%)
                      </div>
                      <div class="bg-sky-600 text-white flex items-center justify-center" style="width: 43.75%">
                        7 Combat (43.75%)
                      </div>
                    </div>
                  </div>

                  <div>
                    <div class="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <span>By Classical Non-King Material (39 Points)</span>
                      <span class="font-mono tabular-nums text-slate-900 font-semibold">20.51% Pawns · 79.49% Combat</span>
                    </div>
                    <div class="w-full h-8 rounded-xl overflow-hidden flex border border-slate-200 font-mono text-xs font-semibold tabular-nums">
                      <div class="bg-slate-400 text-white flex items-center justify-center" style="width: 20.51%">
                        8 pts
                      </div>
                      <div class="bg-sky-700 text-white flex items-center justify-center" style="width: 79.49%">
                        31 pts Combat Corps: Q, R, B, N (79.49%)
                      </div>
                    </div>
                  </div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200 text-xs">
                  <div>
                    <div class="text-slate-500">Exempt Anchors</div>
                    <div class="font-mono font-bold text-slate-900 tabular-nums mt-0.5">8 Pawns + 1 King</div>
                  </div>
                  <div>
                    <div class="text-slate-500">Combat Corps</div>
                    <div class="font-mono font-bold text-sky-700 tabular-nums mt-0.5">1Q · 2R · 2B · 2N</div>
                  </div>
                  <div>
                    <div class="text-slate-500">Combat Value</div>
                    <div class="font-mono font-bold text-slate-900 tabular-nums mt-0.5">31 / 39 pts</div>
                  </div>
                  <div>
                    <div class="text-slate-500">Overlap Window</div>
                    <div class="font-mono font-bold text-sky-700 tabular-nums mt-0.5">Totals 5–8</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Combat Point Table & Single-Roll Overlap -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 overflow-x-auto">
                <h2 class="font-headline-sm text-slate-900 font-bold">Official Combat Point Table (Section 3)</h2>
                <p class="text-xs text-slate-600 mt-1 mb-4">Compressed Combat Points keep every tier overlapping the tiers above and below it.</p>
                <table class="w-full text-sm text-left border-collapse min-w-[520px]">
                  <thead>
                    <tr class="border-b border-slate-300 text-xs text-slate-500 font-mono">
                      <th class="py-2.5 pr-3 font-semibold">Piece</th>
                      <th class="py-2.5 px-2 text-center font-semibold">Count</th>
                      <th class="py-2.5 px-2 text-center font-semibold">Classical</th>
                      <th class="py-2.5 px-2 text-center font-semibold">Combat Pts</th>
                      <th class="py-2.5 px-2 text-center font-semibold">1d6 + CP</th>
                      <th class="py-2.5 pl-3 font-semibold">Capture Resolution</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200 text-xs sm:text-sm">
                    @for (p of pieceSpecs; track p.code) {
                      <tr [class]="p.exempt ? 'bg-slate-50/80' : 'hover:bg-slate-50 transition-colors'">
                        <td class="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                          <span class="text-lg mr-2 align-middle">{{ p.symbol }}</span>{{ p.name }}
                        </td>
                        <td class="py-2.5 px-2 text-center font-mono tabular-nums text-slate-700">{{ p.count }}</td>
                        <td class="py-2.5 px-2 text-center font-mono tabular-nums text-slate-700">{{ p.classical ?? 'Exempt' }}</td>
                        <td class="py-2.5 px-2 text-center font-mono tabular-nums font-bold" [class]="p.exempt ? 'text-slate-500' : 'text-sky-700'">
                          {{ p.cp === null ? 'N/A' : (p.exempt ? '0 — Exempt' : p.cp) }}
                        </td>
                        <td class="py-2.5 px-2 text-center font-mono tabular-nums font-semibold text-slate-900">{{ p.range }}</td>
                        <td class="py-2.5 pl-3 text-xs text-slate-600">{{ p.captureRule }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-4">
                <div>
                  <h2 class="font-headline-sm text-slate-900 font-bold">Single-Roll Total Overlap (1d6 + CP)</h2>
                  <p class="text-xs text-slate-600 mt-1">
                    A Queen is 3× a Knight in classical points yet leads by only +2 CP inside a 6-sided die span.
                  </p>
                </div>

                <div class="space-y-3.5 py-2">
                  @for (row of rollRangeBars; track row.label) {
                    <div class="space-y-1">
                      <div class="flex items-center justify-between text-xs">
                        <span class="font-semibold text-slate-900">{{ row.label }}</span>
                        <span class="font-mono tabular-nums text-slate-600">{{ row.min }} – {{ row.max }}</span>
                      </div>
                      <div class="relative h-6 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden">
                        <!-- Overlap Zone 5-8 subtle guide -->
                        <div class="absolute top-0 bottom-0 bg-sky-100/70 border-x border-sky-300/60" style="left: 33.33%; width: 44.44%"></div>
                        <div
                          class="absolute top-1 bottom-1 rounded-md flex items-center justify-center text-[10px] font-mono font-bold text-white"
                          [class]="row.barClass"
                          [style.left.%]="row.leftPct"
                          [style.width.%]="row.widthPct">
                          {{ row.min }}..{{ row.max }}
                        </div>
                      </div>
                    </div>
                  }
                  <div class="flex justify-between text-[10px] font-mono text-slate-500 tabular-nums px-0.5">
                    <span>2</span><span>3</span><span>4</span><span class="text-sky-700 font-bold">5</span><span class="text-sky-700 font-bold">6</span><span class="text-sky-700 font-bold">7</span><span class="text-sky-700 font-bold">8</span><span>9</span><span>10</span><span>11</span>
                  </div>
                </div>

                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                  <strong class="text-slate-900">Shared Danger Zone (5–8):</strong> Every combat piece can land in 5–8 on a single roll. Rolling 6 + 2 = 8 lets a Knight defeat a Queen rolling 1, 2, or 3 (totals 5–7).
                </div>
              </div>
            </div>

            <!-- Combat Resolution Flowchart & 6 Ground Rules -->
            <div class="rounded-2xl bg-white border border-slate-200 p-6 md:p-8 space-y-6">
              <div>
                <h2 class="font-headline-sm text-slate-900 font-bold">Combat Resolution Flowchart &amp; 6 Ground Rules (Section 4)</h2>
                <p class="text-sm text-slate-600 mt-1">Follow this exact sequence whenever a legal chess capture is declared.</p>
              </div>

              <div class="flex flex-col items-center gap-3">
                <div class="w-full max-w-lg rounded-xl bg-slate-900 text-white px-5 py-3.5 text-center">
                  <div class="text-sm font-semibold">1. Legal Chess Capture Attempted</div>
                  <div class="text-xs text-slate-300 mt-0.5">Verify dual-outcome King safety (Rule 15), unless already in check.</div>
                </div>
                <div class="text-slate-400 font-mono text-sm">↓</div>
                <div class="w-full max-w-lg rounded-xl bg-slate-50 border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-900">
                  Is a Pawn or King Attacking or Defending?
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-5 w-full max-w-4xl">
                  <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center space-y-1.5">
                    <div class="text-xs font-mono font-bold text-slate-900">YES · EXEMPT PIECE</div>
                    <div class="text-sm font-bold text-sky-700">Automatic Capture (Zero Dice)</div>
                    <p class="text-xs text-slate-600">Defender removed, attacker takes square, turn ends. Pawn promotion happens immediately after capture.</p>
                  </div>
                  <div class="rounded-xl bg-sky-50/70 border border-sky-200 p-4 text-center space-y-1.5">
                    <div class="text-xs font-mono font-bold text-sky-700">NO · BOTH ARE Q, R, B, OR N</div>
                    <div class="text-sm font-bold text-slate-900">2. Roll 1d6 Each &amp; Add Combat Points</div>
                    <div class="font-mono text-xs text-slate-800 font-semibold">Combat Total = Die Roll + Combat Points</div>
                  </div>
                </div>

                <div class="text-slate-400 font-mono text-sm">↓</div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-5xl">
                  <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center">
                    <div class="text-sm font-bold text-slate-900">Tied Totals — Reroll</div>
                    <p class="text-xs text-slate-600 mt-1">No draws in combat. Both roll 1d6 again until one total is higher.</p>
                  </div>
                  <div class="rounded-xl bg-sky-50 border border-sky-200 p-4 text-center">
                    <div class="text-sm font-bold text-sky-900">Attacker Wins</div>
                    <p class="text-xs text-slate-700 mt-1">Remove defender, attacker moves onto target square, turn ends.</p>
                  </div>
                  <div class="rounded-xl bg-slate-900 text-white border border-slate-800 p-4 text-center">
                    <div class="text-sm font-bold text-white">Defender Wins</div>
                    <p class="text-xs text-slate-300 mt-1">Remove attacker, defender holds square, turn ends (except Rule 8 check defense or No Lost Turn).</p>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-5 border-t border-slate-200 text-xs text-slate-600">
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><strong class="text-slate-900">1. One die each:</strong> Exactly 1d6 per player per battle.</div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><strong class="text-slate-900">2. Pure 1-on-1 duel:</strong> Only the two battling pieces roll.</div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><strong class="text-slate-900">3. Zero bonuses:</strong> Position and nearby pieces add 0.</div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><strong class="text-slate-900">4. Always fatal:</strong> Every resolved clash removes 1 piece.</div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><strong class="text-slate-900">5. Failed attack spends turn:</strong> Except Rule 8 / No Lost Turn.</div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3"><strong class="text-slate-900">6. Legal moves only:</strong> Never declare an illegal move to roll.</div>
              </div>
            </div>

            <!-- Historical Lineage & Deterministic Anchors -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div class="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                <h2 class="font-headline-sm text-slate-900 font-bold">Historical Lineage: Captures vs. Movement</h2>
                <div class="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div class="flex justify-between gap-2"><strong class="text-slate-900">Chaturaji (~1030 CE, India)</strong><span class="font-mono text-slate-500">Input Randomness</span></div>
                    <p class="mt-1">Four-player dice offshoot of 6th-century chaturanga described by Al-Biruni; dice dictate which unit must move.</p>
                  </div>
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div class="flex justify-between gap-2"><strong class="text-slate-900">Grant Acedrex (1283 CE, Castile)</strong><span class="font-mono text-slate-500">Input Randomness</span></div>
                    <p class="mt-1">King Alfonso X’s <em>Libro de los Juegos</em> used an 8-sided die (6-sided in Four Seasons Chess) to pick movable pieces.</p>
                  </div>
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div class="flex justify-between gap-2"><strong class="text-slate-900">Modern Dice &amp; Card Hybrids</strong><span class="font-mono text-slate-500">Extra Gear / Rules</span></div>
                    <p class="mt-1">Online Dice Chess rolls 1–3 dice (often removing check); <em>Knightmare Chess</em> adds 80-card decks; <em>Human Combat Chess</em> adds d6/d8/d10 pools.</p>
                  </div>
                  <div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
                    <div class="flex justify-between gap-2"><strong class="text-sky-900">Dice-Battle Chess (First Edition)</strong><span class="font-mono text-sky-700 font-semibold">Bounded Output</span></div>
                    <p class="mt-1 text-slate-700">Only two d6 dice. Movement, Pawns, Kings, and check stay classical; transparent probability applies only to contested captures after you commit.</p>
                  </div>
                </div>
              </div>

              <div class="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
                <h2 class="font-headline-sm text-slate-900 font-bold">Deterministic Anchors &amp; Special Moves</h2>
                <div class="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <strong class="text-slate-900 text-sm">Pawns — Always Automatic (Rule 6)</strong>
                    <p class="mt-1">No Combat Points. Pawns capture Q, R, B, N, or Pawn automatically, and any piece captures a Pawn with zero dice. A lone Pawn slays a Queen 100% of the time.</p>
                  </div>
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <strong class="text-slate-900 text-sm">King — 0 CP Exempt (Rule 7)</strong>
                    <p class="mt-1">Moves 1 square safely and captures unprotected pieces automatically with no dice. Never physically captured — checkmate ends the game.</p>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <strong class="text-slate-900">Castling (Rule 12)</strong>
                      <p class="mt-1">Standard chess rules, zero dice. Unmoved K &amp; R, clear path, never in, through, or into check.</p>
                    </div>
                    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <strong class="text-slate-900">En Passant (Rule 13)</strong>
                      <p class="mt-1">Immediate next move only after an enemy Pawn’s 2-square jump. Always automatic — no dice.</p>
                    </div>
                  </div>
                  <div class="p-3 rounded-xl bg-sky-50/70 border border-sky-200 text-slate-700">
                    <strong class="text-slate-900">Pawn Promotion (Rule 14):</strong> Capturing on the promotion square resolves automatically <em>before</em> promotion. Once promoted to Q/R/B/N, the piece immediately gains its new CP rating and loses Pawn immunity.
                  </div>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- TAB 2: BOARD LAB & LIVE DICE SIMULATOR -->
        @if (activeTab() === 'lab') {
          <div class="space-y-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <!-- Left: 9 Validated FEN Boards -->
              <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 class="font-headline-sm text-slate-900 font-bold">Validated FEN Board Lab (9 Scenarios)</h2>
                    <p class="text-xs text-slate-600 mt-0.5">Select any official rulebook position or paradox to inspect its board state.</p>
                  </div>
                  <button
                    type="button"
                    (click)="copyActiveFen()"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">{{ copiedFen() ? 'check' : 'content_copy' }}</mat-icon>
                    <span>{{ copiedFen() ? 'FEN Copied' : 'Copy FEN' }}</span>
                  </button>
                </div>

                <!-- Scenario Selector Buttons -->
                <div class="flex flex-wrap gap-1.5">
                  @for (sc of scenarios; track sc.id) {
                    <button
                      type="button"
                      (click)="selectScenario(sc.id)"
                      [class]="activeScenarioId() === sc.id
                        ? 'px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap'
                        : 'px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap'">
                      {{ sc.shortLabel }}
                    </button>
                  }
                </div>

                <!-- Board & Details Grid -->
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                  <div class="sm:col-span-6 space-y-3">
                    <!-- 8x8 Board -->
                    <div class="grid grid-cols-8 aspect-square w-full max-w-[340px] mx-auto border-2 border-slate-900 rounded-xl overflow-hidden shadow-sm">
                      @for (sq of boardSquares(); track sq.coord) {
                        <div
                          [title]="sq.coord"
                          [class]="getSquareClasses(sq)"
                          class="relative flex items-center justify-center select-none text-2xl sm:text-[1.65rem] leading-none">
                          @if (sq.file === 'a') {
                            <span class="absolute top-0.5 left-1 text-[9px] font-mono font-bold text-slate-700/80">{{ sq.rank }}</span>
                          }
                          @if (sq.rank === 1) {
                            <span class="absolute bottom-0.5 right-1 text-[9px] font-mono font-bold text-slate-700/80">{{ sq.file }}</span>
                          }
                          @if (sq.pieceSymbol) {
                            <span [class]="sq.isWhitePiece
                              ? 'text-white [text-shadow:-1px_-1px_0_#0f172a,1px_-1px_0_#0f172a,-1px_1px_0_#0f172a,1px_1px_0_#0f172a,0_1px_2px_rgba(15,23,42,0.4)]'
                              : 'text-slate-900 [text-shadow:0_1px_1px_rgba(255,255,255,0.7)]'">
                              {{ sq.pieceSymbol }}
                            </span>
                          }
                        </div>
                      }
                    </div>

                    <!-- Board Legend -->
                    <div class="flex flex-wrap justify-center gap-3 text-[11px] font-medium text-slate-600">
                      <span class="inline-flex items-center gap-1.5">
                        <span class="w-3 h-3 rounded-xs bg-sky-200 border-2 border-sky-700 inline-block"></span>Attacker
                      </span>
                      <span class="inline-flex items-center gap-1.5">
                        <span class="w-3 h-3 rounded-xs bg-slate-800 border-2 border-slate-950 inline-block"></span>Target / Threat
                      </span>
                      <span class="inline-flex items-center gap-1.5">
                        <span class="w-3 h-3 rounded-xs bg-sky-100 border-2 border-slate-500 inline-block"></span>Safe / Key Sq
                      </span>
                    </div>

                    @if (activeScenario().hasStep2) {
                      <div class="flex justify-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          (click)="setSec9Step(1)"
                          [class]="sec9Step() === 1
                            ? 'px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer'
                            : 'px-3 py-1.5 rounded-lg text-slate-600 hover:bg-white text-xs font-semibold cursor-pointer'">
                          Step 1: Bxd4 Fails
                        </button>
                        <button
                          type="button"
                          (click)="setSec9Step(2)"
                          [class]="sec9Step() === 2
                            ? 'px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold cursor-pointer'
                            : 'px-3 py-1.5 rounded-lg text-slate-600 hover:bg-white text-xs font-semibold cursor-pointer'">
                          Step 2: Extra Defense
                        </button>
                      </div>
                    }
                  </div>

                  <!-- Scenario Readout -->
                  <div class="sm:col-span-6 space-y-3.5">
                    <div>
                      <div class="text-xs font-mono text-sky-700 font-semibold">{{ activeScenario().category }}</div>
                      <h3 class="text-lg font-bold text-slate-900 mt-0.5">{{ activeScenario().title }}</h3>
                    </div>

                    @if (activeScenario().attackerRoll && activeScenario().defenderRoll && (!activeScenario().hasStep2 || sec9Step() === 1)) {
                      <div class="grid grid-cols-2 gap-2.5 text-center">
                        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3">
                          <div class="text-[11px] font-semibold text-slate-700">{{ activeScenario().attackerLabel }}</div>
                          <div class="text-3xl leading-none text-sky-700 my-1.5">{{ dieGlyph(activeScenario().attackerRoll!) }}</div>
                          <div class="text-xs font-mono text-slate-600 tabular-nums">
                            {{ activeScenario().attackerRoll }} + {{ activeScenario().attackerCP }} CP =
                            <strong class="text-slate-900">{{ activeScenario().attackerRoll! + activeScenario().attackerCP! }}</strong>
                          </div>
                        </div>
                        <div class="rounded-xl bg-slate-900 text-white border border-slate-800 p-3">
                          <div class="text-[11px] font-semibold text-slate-200">{{ activeScenario().defenderLabel }}</div>
                          <div class="text-3xl leading-none text-sky-300 my-1.5">{{ dieGlyph(activeScenario().defenderRoll!) }}</div>
                          <div class="text-xs font-mono text-slate-300 tabular-nums">
                            {{ activeScenario().defenderRoll }} + {{ activeScenario().defenderCP }} CP =
                            <strong class="text-white">{{ activeScenario().defenderRoll! + activeScenario().defenderCP! }}</strong>
                          </div>
                        </div>
                      </div>
                    }

                    <div class="rounded-xl bg-sky-50 border border-sky-200 p-3.5 text-xs space-y-1">
                      <div class="font-bold text-slate-900">
                        {{ activeScenario().hasStep2 && sec9Step() === 2 ? 'Step 2: Special Defensive Turn Active' : activeScenario().verdict }}
                      </div>
                      <p class="text-slate-700 leading-relaxed">
                        {{ activeScenario().hasStep2 && sec9Step() === 2 ? activeScenario().step2Summary : activeScenario().summary }}
                      </p>
                    </div>

                    <div class="text-xs text-slate-600 font-medium">{{ activeScenario().oddsNote }}</div>

                    <div class="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-[10px] text-slate-600 break-all">
                      {{ activeFen() }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Right: Live 2d6 Battle Simulator -->
              <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-5">
                <div class="space-y-4">
                  <div class="flex items-center justify-between gap-2">
                    <div>
                      <h2 class="font-headline-sm text-slate-900 font-bold">Live 2d6 Battle Simulator</h2>
                      <p class="text-xs text-slate-500">Auto-rerolls tied totals until resolved.</p>
                    </div>
                    <button
                      type="button"
                      (click)="toggleSound()"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer">
                      <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">{{ soundEnabled() ? 'volume_up' : 'volume_off' }}</mat-icon>
                      <span>{{ soundEnabled() ? 'Sound On' : 'Muted' }}</span>
                    </button>
                  </div>

                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label for="simAtt" class="block text-xs font-medium text-slate-600 mb-1">Attacker (White)</label>
                      <select
                        id="simAtt"
                        [value]="simAttacker()"
                        (change)="onSimAttackerChange($event)"
                        class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="Q">♛ Queen (4 CP)</option>
                        <option value="R">♜ Rook (3 CP)</option>
                        <option value="B">♝ Bishop (2 CP)</option>
                        <option value="N">♞ Knight (2 CP)</option>
                        <option value="P">♟ Pawn (Auto)</option>
                        <option value="K">♚ King (Exempt)</option>
                      </select>
                    </div>
                    <div>
                      <label for="simDef" class="block text-xs font-medium text-slate-600 mb-1">Defender (Black)</label>
                      <select
                        id="simDef"
                        [value]="simDefender()"
                        (change)="onSimDefenderChange($event)"
                        class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500">
                        <option value="Q">♛ Queen (4 CP)</option>
                        <option value="R">♜ Rook (3 CP)</option>
                        <option value="B">♝ Bishop (2 CP)</option>
                        <option value="N">♞ Knight (2 CP)</option>
                        <option value="P">♟ Pawn (Auto)</option>
                      </select>
                    </div>
                  </div>

                  <label class="flex items-center gap-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      [checked]="simGuarded()"
                      (change)="onSimGuardedChange($event)"
                      class="rounded border-slate-300 text-sky-700 focus:ring-sky-500" />
                    <span>Target guarded by <strong>Pawn or King</strong> (attacker auto-recaptured if it wins)</span>
                  </label>

                  <!-- Dice Stage -->
                  <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                    <div class="grid grid-cols-3 items-center text-center gap-2">
                      <div>
                        <div class="text-4xl leading-none text-sky-700 transition-transform duration-150">{{ simDieW() }}</div>
                        <div class="text-xs font-mono font-semibold text-slate-900 mt-1.5 tabular-nums">{{ simLblW() }}</div>
                      </div>
                      <div>
                        <div class="text-[11px] text-slate-500 font-medium">Win Odds</div>
                        <div class="text-xl font-bold font-mono text-slate-900 tabular-nums">{{ simOdds().pctLabel }}</div>
                        <div class="text-[11px] font-mono text-slate-500">{{ simOdds().avgRolls }}</div>
                      </div>
                      <div>
                        <div class="text-4xl leading-none text-slate-900 transition-transform duration-150">{{ simDieB() }}</div>
                        <div class="text-xs font-mono font-semibold text-slate-900 mt-1.5 tabular-nums">{{ simLblB() }}</div>
                      </div>
                    </div>

                    <div class="rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-center text-xs font-medium text-slate-800">
                      {{ simOutcome() }}
                    </div>
                  </div>

                  <div class="flex gap-2">
                    <button
                      type="button"
                      (click)="runSimBattle()"
                      class="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-colors cursor-pointer">
                      <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">casino</mat-icon>
                      <span>Roll Battle</span>
                    </button>
                    <button
                      type="button"
                      (click)="runSimTen()"
                      class="py-2.5 px-3.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap">
                      Sim ×10
                    </button>
                    <button
                      type="button"
                      (click)="resetSim()"
                      class="py-2.5 px-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap">
                      Reset
                    </button>
                  </div>
                </div>

                <!-- Battle Log -->
                <div class="pt-4 border-t border-slate-200">
                  <div class="flex items-center justify-between text-xs font-mono text-slate-600 mb-2 tabular-nums">
                    <span class="font-semibold text-slate-900">Battle Log</span>
                    <span>{{ simWins() }} W – {{ simLosses() }} L · {{ simUpsets() }} Upsets</span>
                  </div>
                  @if (simLog().length === 0) {
                    <div class="text-xs text-slate-500 py-2">Roll a battle to start tracking live dice outcomes and reroll chains.</div>
                  } @else {
                    <div class="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      @for (entry of simLog(); track entry.id) {
                        <div class="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[11px] font-mono text-slate-700">
                          {{ entry.text }}
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>

            <!-- Check & Draw Reference Strip -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div class="rounded-2xl bg-white border border-slate-200 p-4">
                <div class="text-xs font-mono font-bold text-sky-700 mb-1">Special Defensive Turn (Rule 8)</div>
                <p class="text-xs text-slate-600 leading-relaxed">If your King is in check and a defending combat capture fails, you immediately get another legal defense — never an unrelated move.</p>
              </div>
              <div class="rounded-2xl bg-white border border-slate-200 p-4">
                <div class="text-xs font-mono font-bold text-slate-900 mb-1">Dual-Outcome Safety (Rule 15)</div>
                <p class="text-xs text-slate-600 leading-relaxed">Ordinary captures must leave your King safe whether you <em>win</em> and move or <em>lose</em> and vanish, locking absolute pins.</p>
              </div>
              <div class="rounded-2xl bg-white border border-slate-200 p-4">
                <div class="text-xs font-mono font-bold text-slate-900 mb-1">Checkmate &amp; Stalemate (Rule 10)</div>
                <p class="text-xs text-slate-600 leading-relaxed">Checkmate ends play when zero legal escapes, blocks, or capture attempts remain. Any legal capture attempt prevents stalemate.</p>
              </div>
              <div class="rounded-2xl bg-white border border-slate-200 p-4">
                <div class="text-xs font-mono font-bold text-sky-700 mb-1">50-Move &amp; Repetition (Rule 16)</div>
                <p class="text-xs text-slate-600 leading-relaxed">Mutual agreement, 3-fold repetition, and 50-move rule apply. Every resolved dice battle removes a piece and resets the 50-move clock.</p>
              </div>
            </div>
          </div>
        }

        <!-- TAB 3: 2d6 PROBABILITY ENGINE -->
        @if (activeTab() === 'math') {
          <div class="space-y-8">
            <!-- Cross-Filtered 6x6 Matrix -->
            <div class="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="font-headline-sm text-slate-900 font-bold">Interactive 6×6 Exact Outcome Matrix (36 Ordered Pairs)</h2>
                  <p class="text-xs text-slate-600 mt-0.5">Every battle reduces to +0, +1, or +2 CP differential. Inspect every (Higher Die, Lower Die) margin.</p>
                </div>
                <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    (click)="setMatrixDiff(0)"
                    [class]="matrixDiff() === 0
                      ? 'px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap'
                      : 'px-3.5 py-1.5 rounded-lg text-slate-600 hover:bg-white text-xs font-semibold cursor-pointer whitespace-nowrap'">
                    +0 CP (Equal)
                  </button>
                  <button
                    type="button"
                    (click)="setMatrixDiff(1)"
                    [class]="matrixDiff() === 1
                      ? 'px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap'
                      : 'px-3.5 py-1.5 rounded-lg text-slate-600 hover:bg-white text-xs font-semibold cursor-pointer whitespace-nowrap'">
                    +1 CP (R/N, Q/R)
                  </button>
                  <button
                    type="button"
                    (click)="setMatrixDiff(2)"
                    [class]="matrixDiff() === 2
                      ? 'px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap'
                      : 'px-3.5 py-1.5 rounded-lg text-slate-600 hover:bg-white text-xs font-semibold cursor-pointer whitespace-nowrap'">
                    +2 CP (Q/N, Q/B)
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div class="lg:col-span-6 overflow-x-auto">
                  <div class="min-w-[300px] max-w-md mx-auto">
                    <div class="text-center text-[11px] font-mono font-semibold text-slate-600 mb-1.5">Lower-CP Piece Die Roll →</div>
                    <div class="grid grid-cols-7 gap-1 text-center font-mono text-xs tabular-nums">
                      <div class="py-1.5 text-[10px] font-bold text-slate-400">H \ L</div>
                      @for (col of dieFaces; track col) {
                        <div class="py-1.5 rounded-md bg-slate-100 font-bold text-slate-900">{{ col }}</div>
                      }
                      @for (row of matrixRows(); track row.highDie) {
                        <div class="py-2 rounded-md bg-sky-50 font-bold text-sky-800">{{ row.highDie }}</div>
                        @for (cell of row.cells; track cell.lowDie) {
                          <div
                            [title]="'Higher ' + cell.highDie + ' (+' + matrixDiff() + ') vs Lower ' + cell.lowDie + ': ' + cell.label"
                            [class]="cell.outcome === 'win'
                              ? 'py-2 rounded-md bg-sky-100 text-sky-900 border border-sky-200 font-semibold'
                              : (cell.outcome === 'loss'
                                ? 'py-2 rounded-md bg-slate-900 text-white border border-slate-800 font-semibold'
                                : 'py-2 rounded-md bg-slate-200 text-slate-700 border border-slate-300 font-semibold')">
                            {{ cell.label }}
                          </div>
                        }
                      }
                    </div>
                    <div class="text-center text-[11px] font-mono font-semibold text-sky-700 mt-1.5">Rows = Higher-CP Piece Die Roll ↓</div>
                  </div>
                </div>

                <div class="lg:col-span-6 space-y-4">
                  <h3 class="text-base font-bold text-slate-900">{{ matrixStats().title }}</h3>

                  <div class="grid grid-cols-3 gap-3 text-center">
                    <div class="rounded-xl bg-sky-50 border border-sky-200 p-3.5">
                      <div class="text-[11px] text-sky-800 font-medium">Higher Wins</div>
                      <div class="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">{{ matrixStats().wins }}/36</div>
                      <div class="text-xs font-mono text-sky-700 font-semibold tabular-nums">{{ matrixStats().winPct }}% res.</div>
                    </div>
                    <div class="rounded-xl bg-slate-900 text-white border border-slate-800 p-3.5">
                      <div class="text-[11px] text-slate-300 font-medium">Upset Wins</div>
                      <div class="text-2xl font-bold font-mono text-white tabular-nums mt-0.5">{{ matrixStats().losses }}/36</div>
                      <div class="text-xs font-mono text-sky-300 font-semibold tabular-nums">{{ matrixStats().lossPct }}% res.</div>
                    </div>
                    <div class="rounded-xl bg-slate-100 border border-slate-200 p-3.5">
                      <div class="text-[11px] text-slate-600 font-medium">Tie Reroll</div>
                      <div class="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">{{ matrixStats().ties }}/36</div>
                      <div class="text-xs font-mono text-slate-600 font-semibold tabular-nums">{{ matrixStats().tiePct }}%</div>
                    </div>
                  </div>

                  <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 space-y-1.5 font-mono tabular-nums">
                    <div>Resolved Fraction: <strong class="text-slate-900">{{ matrixStats().wins }}/{{ matrixStats().decisive }}</strong> vs. <strong class="text-sky-700">{{ matrixStats().losses }}/{{ matrixStats().decisive }}</strong></div>
                    <div>Expected Rolls Per Duel: <strong class="text-slate-900">{{ matrixStats().expRolls }}</strong> · First-Roll Resolution: <strong class="text-sky-700">{{ matrixStats().firstRollPct }}%</strong></div>
                  </div>

                  <p class="text-xs text-slate-600 leading-relaxed">
                    Light blue cells show Higher-CP wins, dark slate cells show Underdog upsets, and gray cells show ties that immediately reroll without altering the win-to-loss ratio.
                  </p>
                </div>
              </div>
            </div>

            <!-- Resolved Win Odds & Roll Distribution -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 class="font-headline-sm text-slate-900 font-bold">Resolved Win vs. Upset Odds</h2>
                  <p class="text-xs text-slate-600 mt-0.5">Exact resolved percentages after tie rerolls (First Edition Rule 17 rounds +1 to 67.7% / 32.3%).</p>
                </div>

                <div class="space-y-3.5">
                  @for (row of winProbRows; track row.label) {
                    <div class="space-y-1">
                      <div class="flex items-center justify-between text-xs">
                        <span class="font-semibold text-slate-900">{{ row.label }}</span>
                        <span class="font-mono tabular-nums text-slate-600">{{ row.favPct }}% vs. {{ row.dogPct }}%</span>
                      </div>
                      <div class="w-full h-7 rounded-lg overflow-hidden flex border border-slate-200 font-mono text-[11px] font-semibold tabular-nums">
                        <div class="bg-sky-700 text-white flex items-center justify-center" [style.width.%]="row.favPct">
                          {{ row.favPct }}%
                        </div>
                        <div class="bg-slate-900 text-white flex items-center justify-center" [style.width.%]="row.dogPct">
                          {{ row.dogPct }}%
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </div>

              <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 class="font-headline-sm text-slate-900 font-bold">Roll-Count Reroll Distribution</h2>
                  <p class="text-xs text-slate-600 mt-0.5">83.33%–88.89% of battles finish on Roll 1; fewer than 0.5% ever reach 4+ rolls.</p>
                </div>

                <div class="overflow-x-auto">
                  <table class="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr class="border-b border-slate-300 font-mono text-slate-500">
                        <th class="py-2 pr-2 font-semibold">Rolls</th>
                        <th class="py-2 px-2 text-right font-semibold">+0 CP</th>
                        <th class="py-2 px-2 text-right font-semibold">+1 CP</th>
                        <th class="py-2 pl-2 text-right font-semibold">+2 CP</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200 font-mono tabular-nums">
                      @for (r of rollDistribution; track r.rolls) {
                        <tr>
                          <td class="py-2.5 pr-2 font-semibold text-slate-900">{{ r.rolls }}</td>
                          <td class="py-2.5 px-2 text-right text-slate-700">{{ r.d0.toFixed(2) }}%</td>
                          <td class="py-2.5 px-2 text-right text-sky-700 font-semibold">{{ r.d1.toFixed(2) }}%</td>
                          <td class="py-2.5 pl-2 text-right text-slate-900 font-semibold">{{ r.d2.toFixed(2) }}%</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                  Average rolls per duel: <strong class="text-slate-900 font-mono">1.200</strong> (+0), <strong class="text-sky-700 font-mono">1.161</strong> (+1), <strong class="text-slate-900 font-mono">1.125</strong> (+2).
                </div>
              </div>
            </div>

            <!-- Full-Game Upset Calculator -->
            <div class="rounded-2xl bg-white border border-slate-200 p-6">
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div class="lg:col-span-6 space-y-4">
                  <div>
                    <h2 class="font-headline-sm text-slate-900 font-bold">Full-Game Upset Likelihood Calculator</h2>
                    <p class="text-xs text-slate-600 mt-0.5">Defaults match the illustrative match (four +1 CP battles and two +2 CP battles).</p>
                  </div>

                  <div>
                    <div class="flex justify-between text-xs font-semibold text-slate-900 mb-1.5">
                      <span>+1 CP Battles (R vs N/B or Q vs R)</span>
                      <span class="font-mono text-sky-700 tabular-nums">{{ matchB1() }} battles</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="12"
                      [value]="matchB1()"
                      (input)="onMatchB1Change($event)"
                      class="w-full accent-sky-700 cursor-pointer" />
                  </div>

                  <div>
                    <div class="flex justify-between text-xs font-semibold text-slate-900 mb-1.5">
                      <span>+2 CP Battles (Q vs N/B)</span>
                      <span class="font-mono text-slate-900 tabular-nums">{{ matchB2() }} battles</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="8"
                      [value]="matchB2()"
                      (input)="onMatchB2Change($event)"
                      class="w-full accent-slate-900 cursor-pointer" />
                  </div>
                </div>

                <div class="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                  <div class="rounded-xl bg-slate-900 text-white p-4">
                    <div class="text-xs text-slate-300">≥ 1 Upset Odds</div>
                    <div class="text-3xl font-bold font-mono tabular-nums mt-1">{{ matchUpsetStats().atLeastOne }}%</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">Probability per match</div>
                  </div>
                  <div class="rounded-xl bg-sky-50 border border-sky-200 p-4">
                    <div class="text-xs text-sky-800">Expected Upsets</div>
                    <div class="text-3xl font-bold font-mono text-slate-900 tabular-nums mt-1">{{ matchUpsetStats().expected }}</div>
                    <div class="text-[11px] text-slate-600 mt-0.5">Average per match</div>
                  </div>
                  <div class="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div class="text-xs text-slate-600">All Favorites Hold</div>
                    <div class="text-3xl font-bold font-mono text-slate-900 tabular-nums mt-1">{{ matchUpsetStats().zeroUpsets }}%</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Zero-upset match</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- TAB 4: STRATEGY & EXPECTED VALUE -->
        @if (activeTab() === 'strategy') {
          <div class="space-y-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <!-- EV Comparison Chart -->
              <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 class="font-headline-sm text-slate-900 font-bold">Expected Net Material Swing (Pawns)</h2>
                    <p class="text-xs text-slate-600 mt-0.5">Undefended targets vs. Pawn/King-guarded traps (classical N/B=3, R=5, Q=9).</p>
                  </div>
                  <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                    <button
                      type="button"
                      (click)="setEvFilter('both')"
                      [class]="evFilter() === 'both' ? 'px-2.5 py-1 rounded-lg bg-slate-900 text-white cursor-pointer' : 'px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white cursor-pointer'">
                      Both
                    </button>
                    <button
                      type="button"
                      (click)="setEvFilter('undefended')"
                      [class]="evFilter() === 'undefended' ? 'px-2.5 py-1 rounded-lg bg-slate-900 text-white cursor-pointer' : 'px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white cursor-pointer'">
                      Undefended
                    </button>
                    <button
                      type="button"
                      (click)="setEvFilter('guarded')"
                      [class]="evFilter() === 'guarded' ? 'px-2.5 py-1 rounded-lg bg-slate-900 text-white cursor-pointer' : 'px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white cursor-pointer'">
                      Guarded
                    </button>
                  </div>
                </div>

                <div class="space-y-3">
                  @for (row of evMatchups; track row.label) {
                    <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                      <div class="flex items-center justify-between text-xs">
                        <span class="font-semibold text-slate-900">{{ row.label }}</span>
                        <span class="font-mono text-slate-500 tabular-nums">SD {{ row.sd.toFixed(2) }} · Swing {{ row.swing }} pts</span>
                      </div>

                      @if (evFilter() === 'both' || evFilter() === 'undefended') {
                        <div class="flex items-center gap-3 text-xs font-mono tabular-nums">
                          <span class="w-24 text-slate-600 shrink-0">Undefended</span>
                          <div class="flex-1 h-4 bg-white border border-slate-200 rounded-md overflow-hidden relative">
                            <div
                              class="h-full rounded-sm"
                              [class]="row.undefendedEv >= 0 ? 'bg-sky-700' : 'bg-slate-600'"
                              [style.width.%]="evBarWidth(row.undefendedEv)">
                            </div>
                          </div>
                          <span class="w-16 text-right font-bold" [class]="row.undefendedEv >= 0 ? 'text-sky-700' : 'text-slate-900'">
                            {{ formatSigned(row.undefendedEv) }}
                          </span>
                        </div>
                      }

                      @if (evFilter() === 'both' || evFilter() === 'guarded') {
                        <div class="flex items-center gap-3 text-xs font-mono tabular-nums">
                          <span class="w-24 text-slate-600 shrink-0">Guarded</span>
                          <div class="flex-1 h-4 bg-white border border-slate-200 rounded-md overflow-hidden relative">
                            <div class="h-full bg-slate-900 rounded-sm" [style.width.%]="evBarWidth(row.guardedEv)"></div>
                          </div>
                          <span class="w-16 text-right font-bold text-slate-900">
                            {{ formatSigned(row.guardedEv) }}
                          </span>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- Interactive EV Calculator -->
              <div class="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-5">
                <div class="space-y-4">
                  <div>
                    <h2 class="font-headline-sm text-slate-900 font-bold">Interactive EV &amp; Break-Even Calculator</h2>
                    <p class="text-xs text-slate-600 mt-0.5">Compute exact expected material swing, volatility (SD), and tactical guidance.</p>
                  </div>

                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label for="evAtt" class="block text-xs font-medium text-slate-600 mb-1">Attacker</label>
                      <select
                        id="evAtt"
                        [value]="evAttacker()"
                        (change)="onEvAttackerChange($event)"
                        class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900">
                        <option value="Q">Queen (9 / 4 CP)</option>
                        <option value="R">Rook (5 / 3 CP)</option>
                        <option value="N">Minor N/B (3 / 2 CP)</option>
                      </select>
                    </div>
                    <div>
                      <label for="evDef" class="block text-xs font-medium text-slate-600 mb-1">Target</label>
                      <select
                        id="evDef"
                        [value]="evDefender()"
                        (change)="onEvDefenderChange($event)"
                        class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900">
                        <option value="Q">Queen (9 / 4 CP)</option>
                        <option value="R">Rook (5 / 3 CP)</option>
                        <option value="N">Minor N/B (3 / 2 CP)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label for="evGuard" class="block text-xs font-medium text-slate-600 mb-1">Target Protection</label>
                    <select
                      id="evGuard"
                      [value]="evProtection()"
                      (change)="onEvProtectionChange($event)"
                      class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900">
                      <option value="undefended">Undefended (hanging)</option>
                      <option value="pawn">Guarded by Pawn or King (auto recapture)</option>
                      <option value="combat">Guarded only by same-tier Combat Piece</option>
                    </select>
                  </div>

                  <!-- Live Results -->
                  <div class="grid grid-cols-2 gap-3 text-center">
                    <div class="rounded-xl bg-slate-900 text-white p-4">
                      <div class="text-xs text-slate-300">Expected Value</div>
                      <div class="text-2xl font-bold font-mono tabular-nums mt-1">{{ formatSigned(evCalc().ev) }}</div>
                      <div class="text-[11px] text-slate-400">pawns net</div>
                    </div>
                    <div class="rounded-xl bg-sky-50 border border-sky-200 p-4">
                      <div class="text-xs text-sky-800">Win Probability</div>
                      <div class="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">{{ evCalc().winPct }}%</div>
                      <div class="text-[11px] text-slate-600">SD {{ evCalc().sd }} · Swing {{ evCalc().swing }}</div>
                    </div>
                  </div>

                  <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700 space-y-1.5 leading-relaxed">
                    <div><strong class="text-slate-900">Break-Even Target Value:</strong> <span class="font-mono font-bold text-sky-700 tabular-nums">{{ evCalc().breakEven }} pawns</span></div>
                    <p>{{ evCalc().advice }}</p>
                  </div>
                </div>

                <div class="pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <strong class="text-slate-900">Key insight:</strong> Against an undefended Queen, a Minor piece breaks even only if the target is worth <strong>13.0 pawns</strong> — yet trailing players may still take the asymmetric +9 vs. −3 comeback gamble.
                </div>
              </div>
            </div>

            <!-- 3 Strategic Doctrines -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
                <h3 class="text-base font-bold text-slate-900">1. Build the Pawn-Guard Fortress</h3>
                <p class="text-xs text-slate-600 leading-relaxed">
                  Every piece guarded by a Pawn or King guarantees the attacker dies 100% of the time — either in combat or via automatic recapture. Even Q → Guarded Q drops to <strong class="text-slate-900 font-mono">−4.50 EV</strong> and Minor → Guarded Q crashes to <strong class="text-slate-900 font-mono">−1.31 EV</strong>.
                </p>
              </div>
              <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
                <h3 class="text-base font-bold text-slate-900">2. Exploit Combat-Piece Deterrence</h3>
                <p class="text-xs text-slate-600 leading-relaxed">
                  When Black defends a Knight solely with a second Knight, capturing with your Queen is no longer a −6.0 blunder. If your Queen wins (81.25%), the second Knight faces a <strong class="text-slate-900 font-mono">−0.75 EV</strong> recapture roll; if Black declines, your Queen nets <strong class="text-sky-700 font-mono">+0.75 EV</strong>.
                </p>
              </div>
              <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
                <h3 class="text-base font-bold text-slate-900">3. Match Variance to the Scoreboard</h3>
                <p class="text-xs text-slate-600 leading-relaxed">
                  Ahead in material? Avoid Queen-vs-Queen (<strong class="text-slate-900 font-mono">0.00 EV</strong>, <strong class="text-slate-900 font-mono">9.00 SD</strong>, 18-pt swing). Trailing? Hunt Rooks and Queens with deterministic Pawns first, or take asymmetric N → Q comeback shots.
                </p>
              </div>
            </div>
          </div>
        }

        <!-- TAB 5: OPTIONAL VARIANT (NO LOST TURN) -->
        @if (activeTab() === 'variant') {
          <div class="space-y-8">
            <div class="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-mono text-sky-700 font-semibold">Optional House Rule · Mutual Agreement</div>
                  <h2 class="font-headline-sm text-slate-900 font-bold mt-0.5">The No Lost Turn Rule &amp; “Strongest First” Siege Sequencer</h2>
                  <p class="text-xs text-slate-600 mt-1 max-w-3xl">
                    Losing a dice battle removes your attacker <em>without ending your turn</em> — keep moving until you succeed in a capture or play a quiet move. Compare committed 2-piece attack orders below.
                  </p>
                </div>

                <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                  <button
                    type="button"
                    (click)="setSiegeOrder('strongest')"
                    [class]="siegeOrder() === 'strongest' ? 'px-3 py-1.5 rounded-lg bg-slate-900 text-white cursor-pointer whitespace-nowrap' : 'px-3 py-1.5 rounded-lg text-slate-600 hover:bg-white cursor-pointer whitespace-nowrap'">
                    Strongest First
                  </button>
                  <button
                    type="button"
                    (click)="setSiegeOrder('weakest')"
                    [class]="siegeOrder() === 'weakest' ? 'px-3 py-1.5 rounded-lg bg-slate-900 text-white cursor-pointer whitespace-nowrap' : 'px-3 py-1.5 rounded-lg text-slate-600 hover:bg-white cursor-pointer whitespace-nowrap'">
                    Weakest First
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div class="lg:col-span-5 space-y-4">
                  <div>
                    <label for="sgPair" class="block text-xs font-medium text-slate-600 mb-1">Committed Attacker Pair</label>
                    <select
                      id="sgPair"
                      [value]="siegePairId()"
                      (change)="onSiegePairChange($event)"
                      class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900">
                      @for (pair of siegePairs; track pair.id) {
                        <option [value]="pair.id">{{ pair.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs font-mono font-bold text-sky-900 text-center">
                    Order: {{ pieceName(siegeCalc().first) }} → {{ pieceName(siegeCalc().second) }} vs. {{ pieceName(activeSiegePair().target) }}
                  </div>

                  <div class="grid grid-cols-3 gap-2.5 text-center">
                    <div class="rounded-xl bg-slate-900 text-white p-3.5">
                      <div class="text-[11px] text-slate-300">Kill Odds</div>
                      <div class="text-xl font-bold font-mono tabular-nums mt-0.5">{{ siegeCalc().killPct.toFixed(2) }}%</div>
                    </div>
                    <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                      <div class="text-[11px] text-slate-500">Selected EV</div>
                      <div class="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">{{ formatSigned(siegeCalc().ev) }}</div>
                    </div>
                    <div class="rounded-xl bg-sky-50 border border-sky-200 p-3.5">
                      <div class="text-[11px] text-sky-800">Strongest Saves</div>
                      <div class="text-xl font-bold font-mono text-sky-700 tabular-nums mt-0.5">+{{ siegeCalc().saved.toFixed(2) }}</div>
                    </div>
                  </div>

                  <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                    <strong class="text-slate-900">Smith’s Rule Cost Index vs. Queen:</strong>
                    <span class="font-mono"> ((1−p)/p) × V<sub>att</sub></span> → Queen <strong class="font-mono">9.00</strong> &lt; Rook <strong class="font-mono">10.50</strong> &lt; Minor <strong class="font-mono">13.00</strong>. Both orders produce the identical kill percentage, yet leading with your strongest attacker ends the siege sooner and saves expected material.
                  </div>
                </div>

                <!-- Order Comparison Table -->
                <div class="lg:col-span-7 overflow-x-auto">
                  <table class="w-full text-xs sm:text-sm text-left border-collapse min-w-[460px]">
                    <thead>
                      <tr class="border-b border-slate-300 font-mono text-xs text-slate-500">
                        <th class="py-2.5 pr-3 font-semibold">Committed Pair</th>
                        <th class="py-2.5 px-2 text-right font-semibold">Kill %</th>
                        <th class="py-2.5 px-2 text-right font-semibold">Strongest First</th>
                        <th class="py-2.5 px-2 text-right font-semibold">Weakest First</th>
                        <th class="py-2.5 pl-2 text-right font-semibold">Saved</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200 font-mono tabular-nums">
                      @for (row of allSiegeSummaries; track row.id) {
                        <tr [class]="row.id === siegePairId() ? 'bg-sky-50/70' : ''">
                          <td class="py-2.5 pr-3 font-sans font-semibold text-slate-900">{{ row.label }}</td>
                          <td class="py-2.5 px-2 text-right text-slate-700">{{ row.killPct.toFixed(2) }}%</td>
                          <td class="py-2.5 px-2 text-right font-bold text-sky-700">{{ formatSigned(row.evStrongFirst) }}</td>
                          <td class="py-2.5 px-2 text-right text-slate-700">{{ formatSigned(row.evWeakFirst) }}</td>
                          <td class="py-2.5 pl-2 text-right font-bold text-slate-900">+{{ row.saved.toFixed(2) }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- Single-Turn Multi-Piece Queen Capture Odds + Board Shortcuts -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div>
                  <h3 class="font-headline-sm text-slate-900 font-bold">Single-Turn Multi-Piece Queen-Capture Odds</h3>
                  <p class="text-xs text-slate-600 mt-0.5">Cumulative kill probability when throwing multiple attackers at an opposing Queen in one turn.</p>
                </div>
                <div class="space-y-3">
                  @for (item of queenSiegeOdds; track item.label) {
                    <div class="space-y-1">
                      <div class="flex justify-between text-xs">
                        <span class="font-semibold text-slate-900">{{ item.label }}</span>
                        <span class="font-mono tabular-nums text-slate-700">{{ item.pct.toFixed(2) }}% ({{ item.fraction }})</span>
                      </div>
                      <div class="w-full h-5 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden">
                        <div class="h-full bg-sky-700 rounded-md" [style.width.%]="item.pct"></div>
                      </div>
                    </div>
                  }
                </div>
              </div>

              <div class="lg:col-span-5 space-y-4">
                <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                  <h3 class="text-base font-bold text-slate-900">3-Piece Siege With Safe Fallback</h3>
                  <p class="text-xs text-slate-600 leading-relaxed">
                    Under Standard Rules, losing <code class="font-mono text-slate-900">Rxd5</code> (67.74%) walks into <code class="font-mono text-slate-900">Qxg2#</code>. Under No Lost Turn, fire <code class="font-mono text-slate-900">Rxd5 → Nxd5 → Bxd5</code> (55.28% kill) and still play <code class="font-mono text-slate-900">f3</code> if all three miss.
                  </p>
                  <button
                    type="button"
                    (click)="inspectScenarioInLab('opt-siege')"
                    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                    <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">grid_on</mat-icon>
                    <span>Inspect Board in Lab</span>
                  </button>
                </div>

                <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                  <h3 class="text-base font-bold text-slate-900">Rare Quirk: Mid-Turn Stalemate</h3>
                  <p class="text-xs text-slate-600 leading-relaxed">
                    White plays <code class="font-mono text-slate-900">Rxg3+</code>. If the Rook loses and vanishes, White retains the turn with only a trapped <code class="font-mono text-slate-900">Kh1</code> — not in check, zero legal moves, immediate mid-turn stalemate.
                  </p>
                  <button
                    type="button"
                    (click)="inspectScenarioInLab('opt-stale')"
                    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-xs font-semibold cursor-pointer">
                    <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">grid_on</mat-icon>
                    <span>Inspect Stalemate Board</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- TAB 6: QUICK-START, FAQ & FULL INFOGRAPHIC -->
        @if (activeTab() === 'quickstart') {
          <div class="space-y-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <!-- 13-Step Quick-Start -->
              <div class="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div class="flex items-center justify-between gap-2">
                  <h2 class="font-headline-sm text-slate-900 font-bold">13-Step Quick-Start Rules (Rule 18)</h2>
                  <button
                    type="button"
                    (click)="printPage()"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0">
                    <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">print</mat-icon>
                    <span>Print Sheet</span>
                  </button>
                </div>

                <ol class="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  @for (step of quickStartSteps; track step; let idx = $index) {
                    <li class="flex items-start gap-3">
                      <span class="w-6 h-6 rounded-full bg-slate-900 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {{ idx + 1 }}
                      </span>
                      <span class="leading-relaxed pt-0.5">{{ step }}</span>
                    </li>
                  }
                </ol>
              </div>

              <!-- Searchable FAQ -->
              <div class="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="font-headline-sm text-slate-900 font-bold">Official FAQ (Section 19)</h2>
                  <input
                    type="search"
                    [value]="faqQuery()"
                    (input)="onFaqSearch($event)"
                    placeholder="Filter 11 rules questions..."
                    class="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 w-52" />
                </div>

                <div class="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                  @for (faq of filteredFaqs(); track faq.question) {
                    <div class="rounded-xl border border-slate-200 overflow-hidden">
                      <button
                        type="button"
                        (click)="toggleFaq(faq.question)"
                        class="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
                        <span>{{ faq.question }}</span>
                        <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-sky-700 shrink-0">
                          {{ openFaq() === faq.question ? 'remove' : 'add' }}
                        </mat-icon>
                      </button>
                      @if (openFaq() === faq.question) {
                        <div class="px-4 py-3 text-xs text-slate-700 bg-white border-t border-slate-200 leading-relaxed">
                          {{ faq.answer }}
                        </div>
                      }
                    </div>
                  }
                  @if (filteredFaqs().length === 0) {
                    <div class="text-xs text-slate-500 py-6 text-center">No matching FAQ entries found.</div>
                  }
                </div>
              </div>
            </div>

            <!-- Philosophy Banner -->
            <div class="rounded-2xl bg-slate-900 text-white p-8 text-center space-y-3 border border-slate-800">
              <div class="text-xs font-mono text-sky-300 font-semibold">Section 20 · Philosophy of the Game</div>
              <p class="text-lg sm:text-2xl font-bold max-w-3xl mx-auto leading-snug text-white">
                “A clever underdog or fearless beginner can stun an experienced opponent, and not even a chess engine can guarantee the outcome of a single battle.”
              </p>
              <div class="text-xs font-mono text-slate-300 pt-1">
                Think Strategically · Battle Courageously · Protect Your King
              </div>
            </div>

            <!-- Direct Shortcut to Official Infographic -->
            <div class="rounded-2xl bg-white border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 class="font-headline-sm text-slate-900 font-bold">Official Interactive Infographic &amp; Medium Kit</h2>
                <p class="text-xs text-slate-600 mt-0.5">
                  View the complete Dice-Battle Chess infographic with Chart.js visualizations, interactive boards, and Medium publishing metadata.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="setTab('infographic')"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap">
                  <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">article</mat-icon>
                  <span>View Official Infographic</span>
                </button>
                <a
                  href="/assets/aistudio/dice_battle_chess_medium_article_infographic_0a312f63.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-xs font-semibold transition-colors whitespace-nowrap">
                  <mat-icon class="!text-[16px] !w-[16px] !h-[16px] text-sky-700">open_in_new</mat-icon>
                  <span>Open Full Screen</span>
                </a>
              </div>
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export class ChessComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly tabs: readonly {id: ChessTab; label: string; icon: string}[] = [
    {id: 'infographic', label: 'Official Infographic', icon: 'article'},
    {id: 'overview', label: 'Overview & Rules', icon: 'menu_book'},
    {id: 'lab', label: 'Board Lab & Sim', icon: 'casino'},
    {id: 'math', label: '2d6 Math', icon: 'calculate'},
    {id: 'strategy', label: 'Strategy & EV', icon: 'insights'},
    {id: 'variant', label: 'No Lost Turn', icon: 'bolt'},
    {id: 'quickstart', label: 'Quick-Start & FAQ', icon: 'fact_check'},
  ];

  readonly pieceSpecs = PIECE_SPECS;
  readonly scenarios = CHESS_SCENARIOS;
  readonly evMatchups = EV_MATCHUPS;
  readonly siegePairs = SIEGE_PAIRS;
  readonly queenSiegeOdds = QUEEN_SIEGE_ODDS;
  readonly rollDistribution = ROLL_DISTRIBUTION;
  readonly quickStartSteps = QUICK_START_STEPS;
  readonly dieFaces = [1, 2, 3, 4, 5, 6] as const;

  readonly rollRangeBars = [
    {label: 'Queen (4 CP)', min: 5, max: 10, leftPct: 33.33, widthPct: 55.56, barClass: 'bg-slate-900'},
    {label: 'Rook (3 CP)', min: 4, max: 9, leftPct: 22.22, widthPct: 55.56, barClass: 'bg-sky-700'},
    {label: 'Bishop (2 CP)', min: 3, max: 8, leftPct: 11.11, widthPct: 55.56, barClass: 'bg-slate-600'},
    {label: 'Knight (2 CP)', min: 3, max: 8, leftPct: 11.11, widthPct: 55.56, barClass: 'bg-slate-600'},
  ] as const;

  readonly winProbRows = [
    {label: 'Knight vs. Bishop (+0 CP)', favPct: 50.0, dogPct: 50.0},
    {label: 'Equal Pieces (+0 CP)', favPct: 50.0, dogPct: 50.0},
    {label: 'Rook vs. Knight / Bishop (+1 CP)', favPct: 67.74, dogPct: 32.26},
    {label: 'Queen vs. Rook (+1 CP)', favPct: 67.74, dogPct: 32.26},
    {label: 'Queen vs. Knight / Bishop (+2 CP)', favPct: 81.25, dogPct: 18.75},
  ] as const;

  readonly allSiegeSummaries = SIEGE_PAIRS.map((pair) => {
    const m = computeSiegeMetrics(pair, 'strongest');
    return {
      id: pair.id,
      label: pair.label,
      killPct: m.killPct,
      evStrongFirst: m.evStrongFirst,
      evWeakFirst: m.evWeakFirst,
      saved: m.saved,
    };
  });

  // Active workspace tab
  activeTab = signal<ChessTab>('infographic');

  // Board Lab state
  activeScenarioId = signal<string>('ex-a');
  sec9Step = signal<1 | 2>(1);
  copiedFen = signal<boolean>(false);

  activeScenario = computed<ChessScenario>(() => {
    return this.scenarios.find((s) => s.id === this.activeScenarioId()) ?? this.scenarios[0];
  });

  activeFen = computed<string>(() => {
    const sc = this.activeScenario();
    if (sc.hasStep2 && this.sec9Step() === 2 && sc.step2Fen) {
      return sc.step2Fen;
    }
    return sc.fen;
  });

  boardSquares = computed<BoardSquare[]>(() => {
    const sc = this.activeScenario();
    const fen = this.activeFen();
    const highlights = sc.hasStep2 && this.sec9Step() === 2 && sc.step2Highlights ? sc.step2Highlights : sc.highlights;
    const rows = fen.split(' ')[0].split('/');
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const squares: BoardSquare[] = [];

    for (let r = 0; r < 8; r++) {
      const rank = 8 - r;
      const rowStr = rows[r] ?? '8';
      let col = 0;
      for (let i = 0; i < rowStr.length; i++) {
        const ch = rowStr[i];
        if (ch >= '1' && ch <= '8') {
          const emptyCount = parseInt(ch, 10);
          for (let e = 0; e < emptyCount; e++) {
            const file = files[col];
            const coord = `${file}${rank}`;
            squares.push({
              coord,
              rank,
              file,
              isLight: (r + col) % 2 === 0,
              pieceSymbol: '',
              isWhitePiece: false,
              highlight: highlights[coord] ?? null,
            });
            col++;
          }
        } else {
          const file = files[col];
          const coord = `${file}${rank}`;
          squares.push({
            coord,
            rank,
            file,
            isLight: (r + col) % 2 === 0,
            pieceSymbol: UNICODE_PIECES[ch] ?? '',
            isWhitePiece: ch === ch.toUpperCase(),
            highlight: highlights[coord] ?? null,
          });
          col++;
        }
      }
    }
    return squares;
  });

  // Live 2d6 Simulator state
  simAttacker = signal<ChessPieceCode>('R');
  simDefender = signal<ChessPieceCode>('Q');
  simGuarded = signal<boolean>(false);
  soundEnabled = signal<boolean>(true);
  simDieW = signal<string>('⚅');
  simDieB = signal<string>('⚀');
  simLblW = signal<string>('Ready');
  simLblB = signal<string>('Ready');
  simOutcome = signal<string>('Choose pieces and click Roll Battle to resolve a clash.');
  simWins = signal<number>(0);
  simLosses = signal<number>(0);
  simUpsets = signal<number>(0);
  simLog = signal<SimBattleEntry[]>([]);
  private simLogSeq = 0;

  simOdds = computed(() => getExactCombatOdds(this.simAttacker(), this.simDefender()));

  // 2d6 Math state
  matrixDiff = signal<0 | 1 | 2>(1);
  matchB1 = signal<number>(4);
  matchB2 = signal<number>(2);

  matrixRows = computed(() => {
    const diff = this.matrixDiff();
    return this.dieFaces.map((h) => ({
      highDie: h,
      cells: this.dieFaces.map((l): MatrixCell => {
        const margin = h + diff - l;
        if (margin > 0) return {highDie: h, lowDie: l, margin, outcome: 'win', label: `+${margin}`};
        if (margin < 0) return {highDie: h, lowDie: l, margin, outcome: 'loss', label: `${margin}`};
        return {highDie: h, lowDie: l, margin: 0, outcome: 'tie', label: 'TIE'};
      }),
    }));
  });

  matrixStats = computed(() => {
    const diff = this.matrixDiff();
    let wins = 0;
    let losses = 0;
    let ties = 0;
    for (let h = 1; h <= 6; h++) {
      for (let l = 1; l <= 6; l++) {
        const m = h + diff - l;
        if (m > 0) wins++;
        else if (m < 0) losses++;
        else ties++;
      }
    }
    const decisive = wins + losses;
    const titles: Record<0 | 1 | 2, string> = {
      0: 'Equal Combat Points (+0): N vs B, R vs R, Q vs Q',
      1: 'One-Tier Edge (+1): R vs N/B, Q vs R',
      2: 'Two-Tier Edge (+2): Q vs N, Q vs B',
    };
    return {
      title: titles[diff],
      wins,
      losses,
      ties,
      decisive,
      winPct: ((wins / decisive) * 100).toFixed(2),
      lossPct: ((losses / decisive) * 100).toFixed(2),
      tiePct: ((ties / 36) * 100).toFixed(2),
      expRolls: (36 / decisive).toFixed(3),
      firstRollPct: ((decisive / 36) * 100).toFixed(2),
    };
  });

  matchUpsetStats = computed(() => {
    const b1 = this.matchB1();
    const b2 = this.matchB2();
    const pHold1 = 21 / 31;
    const pHold2 = 13 / 16;
    const pZero = Math.pow(pHold1, b1) * Math.pow(pHold2, b2);
    const pAtLeastOne = 1 - pZero;
    const expected = b1 * (10 / 31) + b2 * (3 / 16);
    return {
      atLeastOne: (pAtLeastOne * 100).toFixed(2),
      zeroUpsets: (pZero * 100).toFixed(2),
      expected: expected.toFixed(2),
    };
  });

  // Strategy & EV state
  evFilter = signal<EvFilterMode>('both');
  evAttacker = signal<ChessPieceCode>('N');
  evDefender = signal<ChessPieceCode>('Q');
  evProtection = signal<ProtectionMode>('pawn');

  evCalc = computed(() => {
    const att = this.evAttacker();
    const def = this.evDefender();
    const prot = this.evProtection();
    const vAtt = PIECE_VALUE_MAP[att];
    const vDef = PIECE_VALUE_MAP[def];
    const p = getExactCombatOdds(att, def).prob;

    let ev = 0;
    let sd = 0;
    let swing = 0;
    let breakEven = 0;
    let advice = '';

    if (prot === 'undefended') {
      ev = p * vDef - (1 - p) * vAtt;
      sd = Math.sqrt(p * (1 - p)) * (vDef + vAtt);
      swing = vDef + vAtt;
      breakEven = ((1 - p) / p) * vAtt;
      advice =
        ev > 0.01
          ? `Favorable undefended capture: wins ${ (p * 100).toFixed(2) }% for an average gain of ${this.formatSigned(ev)} pawns.`
          : ev < -0.01
            ? `Negative EV uphill attack (${this.formatSigned(ev)} pawns). Worth taking mainly when trailing and seeking high-upside variance.`
            : `Even 50/50 coin flip (0.00 EV) with ${sd.toFixed(2)}-pawn volatility. Avoid when ahead in material.`;
    } else if (prot === 'pawn') {
      ev = p * vDef - vAtt;
      sd = Math.sqrt(p * (1 - p)) * vDef;
      swing = vDef;
      breakEven = vAtt / p;
      advice = `Pawn/King fortress guarantees your ${PIECE_NAME_MAP[att]} is lost 100% of the time (either in combat or via automatic recapture), yielding ${this.formatSigned(ev)} pawns.`;
    } else {
      // Guarded by same-tier combat piece (equal to defender)
      const pOpp = getExactCombatOdds(def, att).prob;
      const oppRecapEv = pOpp * vAtt - (1 - pOpp) * vDef;
      if (oppRecapEv <= 0) {
        ev = p * vDef - (1 - p) * vAtt;
        sd = Math.sqrt(p * (1 - p)) * (vDef + vAtt);
        swing = vDef + vAtt;
        breakEven = ((1 - p) / p) * vAtt;
        advice = `Combat-piece deterrence applies! If your ${PIECE_NAME_MAP[att]} wins, the guarding ${PIECE_NAME_MAP[def]} faces a ${this.formatSigned(oppRecapEv)} EV recapture roll and should decline on material odds.`;
      } else {
        const winNet = vDef - oppRecapEv;
        ev = p * winNet - (1 - p) * vAtt;
        sd = Math.sqrt(p * (1 - p)) * (vDef + vAtt);
        swing = vDef + vAtt;
        breakEven = vAtt / p;
        advice = `Opponent holds a favorable ${this.formatSigned(oppRecapEv)} EV recapture roll after your win, pulling your overall expected swing down to ${this.formatSigned(ev)} pawns.`;
      }
    }

    return {
      ev,
      winPct: (p * 100).toFixed(2),
      sd: sd.toFixed(2),
      swing,
      breakEven: breakEven.toFixed(2),
      advice,
    };
  });

  // Variant Siege state
  siegePairId = signal<string>('QN_R');
  siegeOrder = signal<'strongest' | 'weakest'>('strongest');

  activeSiegePair = computed(() => {
    return this.siegePairs.find((p) => p.id === this.siegePairId()) ?? this.siegePairs[0];
  });

  siegeCalc = computed(() => computeSiegeMetrics(this.activeSiegePair(), this.siegeOrder()));

  // Quick-Start, FAQ & Infographic viewer state
  faqQuery = signal<string>('');
  openFaq = signal<string | null>(CHESS_FAQS[0].question);
  infographicTall = signal<boolean>(false);

  filteredFaqs = computed(() => {
    const q = this.faqQuery().trim().toLowerCase();
    if (!q) return CHESS_FAQS;
    return CHESS_FAQS.filter(
      (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  });

  setTab(tab: ChessTab): void {
    this.activeTab.set(tab);
  }

  selectScenario(id: string): void {
    this.activeScenarioId.set(id);
    this.sec9Step.set(1);
    this.copiedFen.set(false);
  }

  setSec9Step(step: 1 | 2): void {
    this.sec9Step.set(step);
  }

  inspectScenarioInLab(id: string): void {
    this.activeScenarioId.set(id);
    this.sec9Step.set(1);
    this.activeTab.set('lab');
  }

  dieGlyph(n: number): string {
    return DIE_GLYPHS[n] ?? '⚅';
  }

  pieceName(code: ChessPieceCode): string {
    return PIECE_NAME_MAP[code];
  }

  getSquareClasses(sq: BoardSquare): string {
    if (sq.highlight === 'attack') {
      return 'bg-sky-200 ring-2 ring-inset ring-sky-700';
    }
    if (sq.highlight === 'target') {
      return 'bg-slate-800/35 ring-2 ring-inset ring-slate-900';
    }
    if (sq.highlight === 'safe') {
      return 'bg-sky-100 ring-2 ring-inset ring-slate-600';
    }
    if (sq.highlight === 'alert') {
      return 'bg-slate-300 ring-2 ring-inset ring-slate-800';
    }
    return sq.isLight ? 'bg-slate-50' : 'bg-sky-100/80';
  }

  copyActiveFen(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const fen = this.activeFen();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(fen).catch(() => {});
    }
    this.copiedFen.set(true);
    setTimeout(() => this.copiedFen.set(false), 1800);
  }

  toggleSound(): void {
    this.soundEnabled.update((v) => !v);
  }

  onSimAttackerChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as ChessPieceCode;
    this.simAttacker.set(val);
  }

  onSimDefenderChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as ChessPieceCode;
    this.simDefender.set(val);
  }

  onSimGuardedChange(event: Event): void {
    this.simGuarded.set((event.target as HTMLInputElement).checked);
  }

  runSimBattle(): void {
    this.playRollTone();
    this.resolveSingleSim(true);
  }

  runSimTen(): void {
    this.playRollTone();
    for (let i = 0; i < 10; i++) {
      this.resolveSingleSim(i === 9);
    }
  }

  private resolveSingleSim(updateFace: boolean): void {
    const att = this.simAttacker();
    const def = this.simDefender();
    const guarded = this.simGuarded();

    if (att === 'P' || att === 'K' || def === 'P') {
      this.simWins.update((w) => w + 1);
      const guardSuffix = guarded ? ' (then auto-recaptured by guard)' : '';
      if (updateFace) {
        this.simDieW.set('✓');
        this.simDieB.set('✕');
        this.simLblW.set(`${PIECE_NAME_MAP[att]} (Auto)`);
        this.simLblB.set(`${PIECE_NAME_MAP[def]} Removed`);
        this.simOutcome.set(`No dice rolled! ${PIECE_NAME_MAP[att]} captures ${PIECE_NAME_MAP[def]} automatically${guardSuffix}.`);
      }
      this.pushSimLog(`Auto: W ${PIECE_NAME_MAP[att]} takes B ${PIECE_NAME_MAP[def]}${guardSuffix}`, true, false);
      return;
    }

    const cpW = PIECE_CP_MAP[att] ?? 0;
    const cpB = PIECE_CP_MAP[def] ?? 0;
    const rounds: string[] = [];
    let rW = 1;
    let rB = 1;
    let tW = 0;
    let tB = 0;
    do {
      rW = Math.floor(Math.random() * 6) + 1;
      rB = Math.floor(Math.random() * 6) + 1;
      tW = rW + cpW;
      tB = rB + cpB;
      rounds.push(`${tW}-${tB}`);
    } while (tW === tB && rounds.length < 25);

    const rerollNote = rounds.length > 1 ? ` (${rounds.length - 1} tie reroll${rounds.length > 2 ? 's' : ''}: ${rounds.join(' → ')})` : '';
    const whiteWon = tW > tB;
    const isUpset = (whiteWon && cpW < cpB) || (!whiteWon && cpB < cpW);

    if (whiteWon) {
      this.simWins.update((w) => w + 1);
    } else {
      this.simLosses.update((l) => l + 1);
    }
    if (isUpset) {
      this.simUpsets.update((u) => u + 1);
    }

    if (updateFace) {
      this.simDieW.set(DIE_GLYPHS[rW]);
      this.simDieB.set(DIE_GLYPHS[rB]);
      this.simLblW.set(`${rW} + ${cpW} = ${tW}`);
      this.simLblB.set(`${rB} + ${cpB} = ${tB}`);

      if (whiteWon) {
        const guardNote = guarded ? ' — then Pawn/King guard recaptures!' : '';
        this.simOutcome.set(
          `White ${PIECE_NAME_MAP[att]} wins${isUpset ? ' (UPSET)' : ''}: ${tW} vs. ${tB}${rerollNote}${guardNote}`
        );
      } else {
        this.simOutcome.set(
          `Black ${PIECE_NAME_MAP[def]} defends${isUpset ? ' (UPSET)' : ''}: ${tB} vs. ${tW}${rerollNote}`
        );
      }
    }

    const logText = whiteWon
      ? `WIN · W ${PIECE_NAME_MAP[att]} ${tW}–${tB} B ${PIECE_NAME_MAP[def]}${isUpset ? ' [UPSET]' : ''}${rerollNote}${guarded ? ' → Recaptured' : ''}`
      : `LOSS · B ${PIECE_NAME_MAP[def]} ${tB}–${tW} W ${PIECE_NAME_MAP[att]}${isUpset ? ' [UPSET]' : ''}${rerollNote}`;
    this.pushSimLog(logText, whiteWon, isUpset);
  }

  private pushSimLog(text: string, isWin: boolean, isUpset: boolean): void {
    this.simLogSeq++;
    const entry: SimBattleEntry = {id: this.simLogSeq, text, isWin, isUpset};
    this.simLog.update((list) => [entry, ...list].slice(0, 20));
  }

  resetSim(): void {
    this.simDieW.set('⚅');
    this.simDieB.set('⚀');
    this.simLblW.set('Ready');
    this.simLblB.set('Ready');
    this.simOutcome.set('Choose pieces and click Roll Battle to resolve a clash.');
    this.simWins.set(0);
    this.simLosses.set(0);
    this.simUpsets.set(0);
    this.simLog.set([]);
  }

  private playRollTone(): void {
    if (!this.soundEnabled() || !isPlatformBrowser(this.platformId)) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // Audio playback blocked or unavailable
    }
  }

  setMatrixDiff(diff: 0 | 1 | 2): void {
    this.matrixDiff.set(diff);
  }

  onMatchB1Change(event: Event): void {
    this.matchB1.set(Number((event.target as HTMLInputElement).value));
  }

  onMatchB2Change(event: Event): void {
    this.matchB2.set(Number((event.target as HTMLInputElement).value));
  }

  setEvFilter(mode: EvFilterMode): void {
    this.evFilter.set(mode);
  }

  onEvAttackerChange(event: Event): void {
    this.evAttacker.set((event.target as HTMLSelectElement).value as ChessPieceCode);
  }

  onEvDefenderChange(event: Event): void {
    this.evDefender.set((event.target as HTMLSelectElement).value as ChessPieceCode);
  }

  onEvProtectionChange(event: Event): void {
    this.evProtection.set((event.target as HTMLSelectElement).value as ProtectionMode);
  }

  evBarWidth(val: number): number {
    return Math.min(100, Math.max(4, (Math.abs(val) / 7.0) * 100));
  }

  formatSigned(val: number): string {
    const fixed = val.toFixed(2);
    return val > 0 ? `+${fixed}` : fixed;
  }

  onSiegePairChange(event: Event): void {
    this.siegePairId.set((event.target as HTMLSelectElement).value);
  }

  setSiegeOrder(order: 'strongest' | 'weakest'): void {
    this.siegeOrder.set(order);
  }

  onFaqSearch(event: Event): void {
    this.faqQuery.set((event.target as HTMLInputElement).value);
  }

  toggleFaq(question: string): void {
    this.openFaq.update((curr) => (curr === question ? null : question));
  }

  toggleInfographicHeight(): void {
    this.infographicTall.update((v) => !v);
  }

  printPage(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }
  }
}
