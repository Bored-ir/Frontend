import { useContext } from 'react';
import { ProfileLanguageContext, type ProfileLanguage } from './profile-language-context';

const translations: Record<string, string> = {
  Workspace: 'فضای کاری',
  Overview: 'نمای کلی',
  'My Boards': 'تابلوهای من',
  Workspaces: 'فضاهای کاری',
  Insights: 'بینش‌ها',
  Reports: 'گزارش‌ها',
  Team: 'تیم',
  Calendar: 'تقویم',
  Account: 'حساب کاربری',
  Profile: 'پروفایل',
  'Engineering Team': 'تیم مهندسی',
  'Current Workspace': 'فضای کاری فعلی',
  'Personal account': 'حساب شخصی',
  'Account menu': 'منوی حساب کاربری',
  'View Profile': 'مشاهده پروفایل',
  Settings: 'تنظیمات',
  Security: 'امنیت',
  'Main navigation': 'پیمایش اصلی',
  'Expand sidebar': 'باز کردن نوار کناری',
  'Collapse sidebar': 'بستن نوار کناری',
  'Search...': 'جستجو...',
  'Profile not found': 'پروفایل پیدا نشد',
  'This user profile is not available.': 'این پروفایل کاربری در دسترس نیست.',
  'Edit Profile': 'ویرایش پروفایل',
  'Account & Security': 'حساب کاربری و امنیت',
  'Change Password': 'تغییر گذرواژه',
  'This action will be implemented in a later development step.':
    'این قابلیت در مرحله‌ای بعدی پیاده‌سازی می‌شود.',
  'The form is not available yet.': 'فرم هنوز در دسترس نیست.',
  'Shared Boards': 'تابلوهای مشترک',
  'Boards you and {name} collaborate on together':
    'تابلوهایی که شما و {name} در آن‌ها همکاری می‌کنید',
  'User identity': 'مشخصات کاربر',
  Bio: 'درباره من',
  Skills: 'مهارت‌ها',
  'No skills added yet': 'هنوز مهارتی اضافه نشده است',
  'Member Since': 'عضویت از',
  'Phone Number': 'شماره تلفن',
  Resume: 'رزومه',
  Uploaded: 'بارگذاری شده',
  'View Resume': 'مشاهده رزومه',
  'Preview unavailable': 'پیش‌نمایش در دسترس نیست',
  'No resume uploaded': 'رزومه‌ای بارگذاری نشده است',
  Password: 'گذرواژه',
  'Update your password to keep your account secure.':
    'برای امنیت حساب خود گذرواژه‌تان را به‌روز کنید.',
  'Select a skill to add': 'مهارتی برای افزودن انتخاب کنید',
  'Selected skills': 'مهارت‌های انتخاب‌شده',
  'No skills selected yet.': 'هنوز مهارتی انتخاب نشده است.',
  'Full Name': 'نام کامل',
  Cancel: 'انصراف',
  'Save Changes': 'ذخیره تغییرات',
  'Update your personal information.': 'اطلاعات شخصی خود را به‌روز کنید.',
  'Choose a JPG, PNG or GIF image.': 'یک تصویر JPG، PNG یا GIF انتخاب کنید.',
  'Maximum image size is 5 MB.': 'حداکثر حجم تصویر ۵ مگابایت است.',
  'Choose a PDF, DOC or DOCX file.': 'یک فایل PDF، DOC یا DOCX انتخاب کنید.',
  'Maximum resume size is 10 MB.': 'حداکثر حجم رزومه ۱۰ مگابایت است.',
  'Full name is required.': 'وارد کردن نام کامل الزامی است.',
  'No shared boards yet.': 'هنوز تابلوی مشترکی وجود ندارد.',
  Sprint: 'اسپرینت',
  Ready: 'آماده',
  'PDF / Word document': 'سند PDF / Word',
  Replace: 'جایگزینی',
  Remove: 'حذف',
  'No resume attached': 'رزومه‌ای پیوست نشده است',
  'Upload Resume': 'بارگذاری رزومه',
  'Choose resume file': 'انتخاب فایل رزومه',
  'Remove {name}': 'حذف {name}',
  'Reset your password': 'بازنشانی گذرواژه',
  'Follow the steps below to verify your phone and configure your credentials.':
    'برای تأیید شماره تلفن و تنظیم گذرواژه، مراحل زیر را دنبال کنید.',
  'Phone number': 'شماره تلفن',
  'Enter your phone number': 'شماره تلفن خود را وارد کنید',
  'Captcha verification': 'تأیید کپچا',
  'Captcha preview: {code}': 'کد کپچا: {code}',
  'Refresh captcha': 'تازه‌سازی کپچا',
  'Captcha code': 'کد کپچا',
  'ENTER CODE ABOVE': 'کد بالا را وارد کنید',
  'SMS verification code': 'کد تأیید پیامکی',
  'Send SMS': 'ارسال پیامک',
  'New password': 'گذرواژه جدید',
  'Enter your new password': 'گذرواژه جدید را وارد کنید',
  'Confirm new password': 'تأیید گذرواژه جدید',
  'Confirm your new password': 'گذرواژه جدید را دوباره وارد کنید',
  Confirm: 'تأیید',
  'Close dialog': 'بستن پنجره',
  'SMS delivery will be available after API integration.':
    'ارسال پیامک پس از اتصال API در دسترس خواهد بود.',
  'Password update will be available after API integration.':
    'تغییر گذرواژه پس از اتصال API در دسترس خواهد بود.',
  'Enter the captcha code.': 'کد کپچا را وارد کنید.',
  'Captcha code does not match.': 'کد کپچا مطابقت ندارد.',
  'Enter your new password.': 'گذرواژه جدید را وارد کنید.',
  'Password must be at least 8 characters.': 'گذرواژه باید دست‌کم ۸ نویسه داشته باشد.',
  'Confirm your new password.': 'گذرواژه جدید را تأیید کنید.',
  'Passwords do not match.': 'گذرواژه‌ها مطابقت ندارند.',
  'Enter the 6-digit SMS code.': 'کد پیامکی ۶ رقمی را وارد کنید.',
  'Enter all 6 digits of the SMS code.': 'هر ۶ رقم کد پیامکی را وارد کنید.',
  'Enter a valid phone number with at least 10 digits.':
    'شماره تلفن معتبر با دست‌کم ۱۰ رقم وارد کنید.',
  'Enter your phone number.': 'شماره تلفن خود را وارد کنید.',
};

export function useProfileText() {
  const language = useContext(ProfileLanguageContext);
  return (text: string, values?: Record<string, string>) =>
    translateProfileText(language, text, values);
}

export function translateProfileText(
  language: ProfileLanguage,
  text: string,
  values?: Record<string, string>,
) {
  let result = language === 'fa' ? (translations[text] ?? text) : text;
  for (const [key, value] of Object.entries(values ?? {}))
    result = result.replace(`{${key}}`, value);
  return result;
}
