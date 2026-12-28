export const csvToCardCopy = {
  en: {
    upload: 'Upload CSV',
    downloadTemplate: 'Download Template',
  },
  fa: {
    upload: 'آپلود CSV',
    downloadTemplate: 'دانلود قالب',
  },
} as const;

const fileErrorMessagesFa: Record<string, string> = {
  'No file was uploaded.': 'فایلی بارگذاری نشده است.',
  'Only .csv files are allowed.': 'فقط فایل‌های .csv مجاز هستند.',
  'Only CSV files are allowed.': 'فقط فایل‌های CSV مجاز هستند.',
  'The uploaded file is empty.': 'فایل بارگذاری‌شده خالی است.',
  'File size must not exceed 50 MB.': 'حجم فایل نباید بیشتر از ۵۰ مگابایت باشد.',
  'The uploaded file is not a valid CSV file.': 'فایل بارگذاری‌شده یک فایل CSV معتبر نیست.',
  'The CSV file must be UTF-8 or Windows-1256 encoded.':
    'فایل CSV باید با UTF-8 یا Windows-1256 کدگذاری شده باشد.',
  'The CSV file is empty.': 'فایل CSV خالی است.',
  "The CSV file must contain a 'Title' (عنوان) column.":
    'فایل CSV باید ستون «Title» یا «عنوان» را داشته باشد.',
  'The CSV file may contain at most 1000 rows.':
    'فایل CSV حداکثر می‌تواند ۱۰۰۰ ردیف داده داشته باشد.',
};

const rowErrorMessagesFa: Record<string, string> = {
  'Title is required.': 'عنوان الزامی است.',
  'Title must be at most 255 characters.': 'عنوان حداکثر می‌تواند ۲۵۵ نویسه باشد.',
  'Priority must be one of: high, medium, low (or زیاد, متوسط, کم).':
    'اولویت باید یکی از مقادیر زیاد، متوسط یا کم باشد.',
  'Story Points must be a positive integer.': 'امتیاز باید یک عدد صحیح مثبت باشد.',
};

const fieldLabelsFa: Record<string, string> = {
  title: 'عنوان',
  priority: 'اولویت',
  'story points': 'امتیاز',
  story_point: 'امتیاز',
  story_points: 'امتیاز',
};

export function localizedImportError(message: string, locale: 'en' | 'fa') {
  return locale === 'fa' ? (fileErrorMessagesFa[message] ?? message) : message;
}

export function localizedRowError(message: string, locale: 'en' | 'fa') {
  return locale === 'fa' ? (rowErrorMessagesFa[message] ?? message) : message;
}

export function localizedImportField(field: string, locale: 'en' | 'fa') {
  return locale === 'fa' ? (fieldLabelsFa[field.toLowerCase()] ?? field) : field;
}
