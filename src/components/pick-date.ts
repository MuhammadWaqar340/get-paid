import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

import { parseLocalDate, toLocalDate } from '@/domain/dates';
import type { LocalDate } from '@/domain/types';

/** Opens Android's calendar dialog. Resolves null if the person cancels. */
export function pickDate(initial: LocalDate, opts: { minimum?: LocalDate; maximum?: LocalDate } = {}): Promise<LocalDate | null> {
  if (Platform.OS !== 'android') return Promise.resolve(null);
  return new Promise((resolve) => {
    DateTimePickerAndroid.open({
      value: parseLocalDate(initial),
      mode: 'date',
      minimumDate: opts.minimum ? parseLocalDate(opts.minimum) : undefined,
      maximumDate: opts.maximum ? parseLocalDate(opts.maximum) : undefined,
      onChange: (event, date) => {
        if (event.type === 'set' && date) resolve(toLocalDate(date));
        else resolve(null);
      },
    });
  });
}

/** Opens Android's clock dialog. Resolves [hour, minute] or null. */
export function pickTime(hour: number, minute: number): Promise<[number, number] | null> {
  if (Platform.OS !== 'android') return Promise.resolve(null);
  return new Promise((resolve) => {
    const value = new Date();
    value.setHours(hour, minute, 0, 0);
    DateTimePickerAndroid.open({
      value,
      mode: 'time',
      onChange: (event, date) => {
        if (event.type === 'set' && date) resolve([date.getHours(), date.getMinutes()]);
        else resolve(null);
      },
    });
  });
}
