import type { Blast } from './specials';
import type { Pos, Special, Tile } from './types';

/** Événements produits par le moteur, rejoués par le rendu pour animer. */

export interface RemovedTile {
  id: number;
  x: number;
  y: number;
  color: number;
  special: Special;
  byMatch: boolean;
}

export interface ClearEvent {
  kind: 'clear';
  cascade: number;
  removed: RemovedTile[];
  created: Array<{ x: number; y: number; tile: Tile }>;
  crates: Array<{ x: number; y: number; hp: number }>;
  sand: Array<{ x: number; y: number; layers: number }>;
  nets: Array<{ x: number; y: number; layers: number }>;
  blasts: Blast[];
  scoreGain: number;
}

export interface FallEvent {
  kind: 'fall';
  moves: Array<{ id: number; from: Pos; to: Pos }>;
  spawns: Array<{ tile: Tile; to: Pos; fromY: number }>;
}

export interface SwapEvent {
  kind: 'swap';
  a: Pos;
  b: Pos;
  valid: boolean;
}

export interface ShuffleEvent {
  kind: 'shuffle';
  moves: Array<{ id: number; from: Pos; to: Pos }>;
  /** Couleur et nature finales de chaque tuile (la sortie de secours peut créer un Phare). */
  recolored: Array<{ id: number; color: number; special: Special }>;
  /** Grille bloquée : aucune paire de tuiles mobiles voisines, plus aucun coup possible. */
  stuck?: true;
}

export interface ConvertEvent {
  kind: 'convert';
  tiles: Array<{ x: number; y: number; tile: Tile }>;
  source: Pos | null;
}

export type GameEvent = ClearEvent | FallEvent | SwapEvent | ShuffleEvent | ConvertEvent;
