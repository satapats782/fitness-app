/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LogEntry {
  id: string;
  type: 'food' | 'activity';
  name: string;
  calories: number;
  timestamp: number;
  macros?: {
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface UserStats {
  dailyGoal: number;
  consumed: number;
  burned: number;
  water: number;
}
