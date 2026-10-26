/**
 * Arcade Cabinet & Game Configuration
 *
 * Single source of truth for arcade cabinet titles, subtitles, and IDs.
 * Renaming a cabinet title is a one-line change here.
 */

export const ARCADE_TITLES = {
  mario: "Mario Retro Run",
  invaders: "Space Invaders DX",
  matrix: "Block Matrix",
} as const;

export const ARCADE_SUBTITLES = {
  mario: "Classic 8-Bit Jump & Run Platformer",
  invaders: "Arcade Retro Alien Defence",
  matrix: "Falling Polyominoes Puzzle",
} as const;

export const ARCADE_STORAGE_KEYS = {
  mario: "portfolio_mario_highscore",
  invaders: "portfolio_invaders_highscore",
  matrix: "portfolio_block_matrix_highscore",
} as const;
