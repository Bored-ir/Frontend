import { expect, test } from 'vitest';
import { localizedImportError, localizedImportField, localizedRowError } from './copy';

const fileErrors = [
  ['No file was uploaded.', 'فایلی بارگذاری نشده است.'],
  ['Only .csv files are allowed.', 'فقط فایل‌های .csv مجاز هستند.'],
  ['Only CSV files are allowed.', 'فقط فایل‌های CSV مجاز هستند.'],
  ['The uploaded file is empty.', 'فایل بارگذاری‌شده خالی است.'],
  ['File size must not exceed 50 MB.', 'حجم فایل نباید بیشتر از ۵۰ مگابایت باشد.'],
  ['The uploaded file is not a valid CSV file.', 'فایل بارگذاری‌شده یک فایل CSV معتبر نیست.'],
  [
    'The CSV file must be UTF-8 or Windows-1256 encoded.',
    'فایل CSV باید با UTF-8 یا Windows-1256 کدگذاری شده باشد.',
  ],
  ['The CSV file is empty.', 'فایل CSV خالی است.'],
  [
    "The CSV file must contain a 'Title' (عنوان) column.",
    'فایل CSV باید ستون «Title» یا «عنوان» را داشته باشد.',
  ],
  [
    'The CSV file may contain at most 1000 rows.',
    'فایل CSV حداکثر می‌تواند ۱۰۰۰ ردیف داده داشته باشد.',
  ],
] as const;

const rowErrors = [
  ['Title is required.', 'عنوان الزامی است.'],
  ['Title must be at most 255 characters.', 'عنوان حداکثر می‌تواند ۲۵۵ نویسه باشد.'],
  [
    'Priority must be one of: high, medium, low (or زیاد, متوسط, کم).',
    'اولویت باید یکی از مقادیر زیاد، متوسط یا کم باشد.',
  ],
  ['Story Points must be a positive integer.', 'امتیاز باید یک عدد صحیح مثبت باشد.'],
] as const;

test.each(fileErrors)('localizes the documented file-level error %s', (message, persian) => {
  expect(localizedImportError(message, 'fa')).toBe(persian);
  expect(localizedImportError(message, 'en')).toBe(message);
});

test.each(rowErrors)('localizes the documented row validation error %s', (message, persian) => {
  expect(localizedRowError(message, 'fa')).toBe(persian);
  expect(localizedRowError(message, 'en')).toBe(message);
});

test('localizes known row field names and preserves fields unknown to the current contract', () => {
  expect(localizedImportField('title', 'fa')).toBe('عنوان');
  expect(localizedImportField('Story Points', 'fa')).toBe('امتیاز');
  expect(localizedImportField('future_field', 'fa')).toBe('future_field');
  expect(localizedImportField('title', 'en')).toBe('title');
});
