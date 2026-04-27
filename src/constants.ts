/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const DEFAULT_GOAL = 2000;

export const INITIAL_USER_STATS = {
  dailyGoal: DEFAULT_GOAL,
  consumed: 0,
  burned: 0,
  water: 0,
};

export const COMMON_ACTIVITIES = [
  { name: 'Walking', calPerMin: 4 },
  { name: 'Running', calPerMin: 10 },
  { name: 'Cycling', calPerMin: 8 },
  { name: 'Swimming', calPerMin: 12 },
  { name: 'Yoga', calPerMin: 3 },
  { name: 'Weightlifting', calPerMin: 6 },
];
