import { tr, type Language } from '../../../shared/config/locale';

export function authCopy(language: Language) {
  return {
    brandName: tr(language, 'KarBoard', 'کاربورد'),

    switchToDark: tr(language, 'Switch to dark mode', 'حالت تیره'),
    switchToLight: tr(language, 'Switch to light mode', 'حالت روشن'),
    switchToPersian: tr(language, 'Switch language to Persian', 'تغییر زبان به فارسی'),
    switchToEnglish: tr(language, 'Switch language to English', 'تغییر زبان به انگلیسی'),

    welcomeBack: tr(language, 'Welcome back', 'خوش آمدید'),
    phoneNumber: tr(language, 'PHONE NUMBER', 'شماره موبایل'),
    phonePlaceholder: tr(language, '0912 345 6789', '۰۹۱۲۳۴۵۶۷۸۹'),
    password: tr(language, 'PASSWORD', 'رمز عبور'),
    passwordPlaceholder: tr(language, 'Enter your password', 'رمز عبور خود را وارد کنید'),
    rememberMe: tr(language, 'Remember me', 'مرا به خاطر بسپار'),
    forgotPassword: tr(language, 'Forgot password?', 'فراموشی رمز عبور'),
    logIn: tr(language, 'Log in', 'ورود'),
    newToKarBoard: tr(language, 'New to KarBoard?', 'هنوز حساب کاربورد ندارید؟'),
    createAnAccount: tr(language, 'Create an account', 'ایجاد حساب کاربری'),
    loginFailed: tr(language, 'Login failed', 'ورود ناموفق بود'),
    loggedInTitle: tr(language, 'Logged in successfully', 'با موفقیت وارد شدید'),
    loggedInBody: tr(language, 'Welcome back to KarBoard.', 'دوباره به کاربورد خوش آمدید.'),

    loginHeroLead: tr(language, 'From idea to execution with', 'با'),
    loginHeroTrail: tr(language, '', '، از ایده تا اجرا همراه شوید'),
    loginHeroBody: tr(
      language,
      'KarBoard gives you all the tools you need for project management so you can organize tasks, monitor progress, and finish projects on time through better collaboration.',
      'کاربورد تمام ابزارهای موردنیاز برای مدیریت پروژه را در اختیار شما قرار می‌دهد تا وظایف را سازمان‌دهی کنید، روند پیشرفت را زیر نظر داشته باشید و با همکاری بهتر، پروژه‌ها را به‌موقع و با موفقیت به پایان برسانید.',
    ),

    boardAria: tr(language, 'Sprint Q4 Execution preview', 'پیش‌نمایش بورد اسپرینت'),
    boardTitle: tr(language, 'Sprint Q4 Execution', 'اسپرینت چهارم'),
    boardComplete: tr(language, '85% Complete', '۸۵٪ تکمیل‌شده'),
    columnTodo: tr(language, 'To Do', 'برای انجام'),
    columnDoing: tr(language, 'In Progress', 'در حال انجام'),
    columnDoingShort: tr(language, 'Doing', 'در حال انجام'),
    columnDone: tr(language, 'Done', 'انجام‌شده'),
    tagDesign: tr(language, 'DESIGN', 'طراحی'),
    tagCoreApi: tr(language, 'CORE API', 'هسته API'),
    tagAuth: tr(language, 'AUTH', 'احراز هویت'),
    metaShipped: tr(language, 'Shipped', 'انجام شد'),

    signupHeading: tr(language, 'Create your account', 'ساخت حساب کاربری'),
    signupPhone: tr(language, 'Phone number', 'شماره موبایل'),
    signupPhonePlaceholder: tr(
      language,
      'Enter your phone number',
      'شماره موبایل خود را وارد کنید',
    ),
    signupPassword: tr(language, 'Password', 'رمز عبور'),
    signupPasswordPlaceholder: tr(language, 'Password', 'رمز عبور'),
    confirmPassword: tr(language, 'Confirm password', 'تکرار رمز عبور'),
    confirmPasswordPlaceholder: tr(language, 'Confirm password', 'تکرار رمز عبور'),
    verificationCaptcha: tr(language, 'Verification captcha', 'کد امنیتی'),
    captchaCode: tr(language, 'Captcha code', 'کد امنیتی'),
    captchaPlaceholder: tr(language, 'Enter captcha code', 'کد تصویر را وارد کنید'),
    smsCode: tr(language, 'SMS verification code', 'کد تأیید پیامکی'),
    expiresIn: tr(language, 'Expires in', 'اعتبار تا'),
    sendSms: tr(language, 'Send SMS', 'ارسال پیامک'),
    sending: tr(language, 'Sending…', 'در حال ارسال…'),
    createAccount: tr(language, 'Create account', 'ساخت حساب'),
    alreadyHaveAccount: tr(language, 'Already have an account?', 'قبلاً حساب ساخته‌اید؟'),
    signIn: tr(language, 'Sign in', 'ورود'),
    smsSentTitle: tr(language, 'SMS sent', 'پیامک ارسال شد'),
    smsSentBody: tr(
      language,
      'Enter the 6-digit verification code we sent to your phone.',
      'کد ۶ رقمی ارسال‌شده به موبایل خود را وارد کنید.',
    ),
    smsFailedTitle: tr(language, 'Could not send SMS', 'ارسال پیامک ممکن نشد'),
    accountCreatedTitle: tr(language, 'Account created', 'حساب ساخته شد'),
    accountCreatedBody: tr(
      language,
      'Your KarBoard account is ready. You can sign in now.',
      'حساب کاربورد شما آماده است. اکنون می‌توانید وارد شوید.',
    ),
    signupFailed: tr(language, 'Sign-up failed', 'ثبت‌نام ناموفق بود'),

    signupHeroLead: tr(language, 'Transform project management with', 'با'),
    signupHeroTrail: tr(language, '', '، مدیریت پروژه را متحول کنید'),
    signupHeroBody: tr(
      language,
      'Manage all your projects, tasks, and team activities in one unified workspace. KarBoard helps you turn ideas into results with better planning, more effective collaboration, and closer tracking.',
      'تمام پروژه‌ها، وظایف و فعالیت‌های تیم خود را در یک فضای کاری یکپارچه مدیریت کنید. کاربورد به شما کمک می‌کند با برنامه‌ریزی بهتر، همکاری مؤثرتر و پیگیری دقیق‌تر، ایده‌هایتان را به نتیجه برسانید.',
    ),
    featureOrganizeTitle: tr(language, 'Smart planning', 'برنامه‌ریزی هوشمندانه'),
    featureOrganizeBody: tr(
      language,
      'Organize your tasks, set priorities, and move project stages forward with more order.',
      'وظایف خود را سازمان‌دهی کنید، اولویت‌ها را مشخص کنید و مراحل پروژه را با نظم بیشتری پیش ببرید.',
    ),
    featureAlignedTitle: tr(language, 'Collaborate in one shared space', 'همکاری در یک فضای مشترک'),
    featureAlignedBody: tr(
      language,
      'Keep team members aligned, divide responsibilities, and stay informed about the latest project changes.',
      'اعضای تیم را هماهنگ نگه دارید، مسئولیت‌ها را تقسیم کنید و از آخرین تغییرات پروژه مطلع شوید.',
    ),
    featureDeliverTitle: tr(language, 'Always one step ahead', 'همیشه یک قدم جلوتر'),
    featureDeliverBody: tr(
      language,
      'Track project progress, identify obstacles, and reach your goals with greater focus.',
      'پیشرفت پروژه‌ها را دنبال کنید، موانع را شناسایی کنید و با تمرکز بیشتری به اهداف خود برسید.',
    ),

    enterPhone: tr(language, 'Enter your phone number.', 'شماره موبایل خود را وارد کنید.'),
    invalidPhone: tr(
      language,
      'Enter a valid phone number with 10 or 11 digits.',
      'شماره موبایل معتبر ۱۰ یا ۱۱ رقمی وارد کنید.',
    ),
    enterPassword: tr(language, 'Enter your password.', 'رمز عبور را وارد کنید.'),
    enterLoginPassword: tr(language, 'Enter your password.', 'رمز عبور را وارد کنید.'),
    passwordTooShort: tr(
      language,
      'Password must be at least 6 characters.',
      'رمز عبور باید حداقل ۶ کاراکتر باشد.',
    ),
    passwordRule: tr(
      language,
      'Password must contain at least 8 characters including uppercase, lowercase, number, and special character.',
      'رمز عبور باید حداقل ۸ کاراکتر باشد و حرف بزرگ، حرف کوچک، عدد و کاراکتر ویژه داشته باشد.',
    ),
    confirmYourPassword: tr(language, 'Confirm your password.', 'رمز عبور را تکرار کنید.'),
    passwordsDoNotMatch: tr(language, 'Passwords do not match.', 'رمزهای عبور یکسان نیستند.'),
    enterCaptcha: tr(language, 'Enter the captcha code.', 'کد تصویر را وارد کنید.'),
    enterOtp: tr(language, 'Enter the 6-digit SMS code.', 'کد ۶ رقمی پیامک را وارد کنید.'),
    enterAllOtp: tr(
      language,
      'Enter all 6 digits of the SMS code.',
      'هر ۶ رقم کد پیامک را وارد کنید.',
    ),
    refreshCaptcha: tr(
      language,
      'Refresh the captcha and try again.',
      'کد تصویر را تازه کنید و دوباره تلاش کنید.',
    ),
  };
}

export type AuthCopy = ReturnType<typeof authCopy>;
