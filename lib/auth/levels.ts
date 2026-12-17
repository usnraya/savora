// School levels and their grades. Choosing one is navigation only; the database checks the grade again.
export type Level = 'sd' | 'smp' | 'sma';

export const levelOrder: readonly Level[] = ['sd', 'smp', 'sma'];
export const levelNames: Record<Level, string> = { sd: 'SD', smp: 'SMP', sma: 'SMA' };
export const levelPurpose: Record<Level, string> = {
  sd: 'Belajar dan bermain',
  smp: 'Belajar dan berteman',
  sma: 'Belajar dan merencanakan masa depan',
};
export const gradesFor: Record<Level, readonly string[]> = {
  sd: ['1', '2', '3', '4', '5', '6'],
  smp: ['7', '8', '9'],
  sma: ['10', '11', '12'],
};

export const isLevel = (value: unknown): value is Level => value === 'sd' || value === 'smp' || value === 'sma';
