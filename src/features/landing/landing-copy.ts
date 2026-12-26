import { tr, type Language } from '../../shared/config/locale';

export function landingCopy(language: Language) {
  return {
    brandName: tr(language, 'KarBoard', 'کاربورد'),
    metaTitle: tr(
      language,
      'KarBoard — Work together. Move forward.',
      'کاربورد — با هم کار کنید. به جلو بروید.',
    ),
    metaDescription: tr(
      language,
      'KarBoard brings workspaces, boards, tasks, sprints, and team updates together so teams can plan work and track progress in one place.',
      'کاربورد فضاهای کار، بردها، وظیفه‌ها، اسپرینت‌ها و به‌روزرسانی‌های تیم را کنار هم می‌آورد تا برنامه‌ریزی و پیگیری پیشرفت در یک جا انجام شود.',
    ),
    navLabel: tr(language, 'Primary', 'اصلی'),
    product: tr(language, 'Product', 'محصول'),
    features: tr(language, 'Features', 'امکانات'),
    solutions: tr(language, 'Solutions', 'کاربردها'),
    logIn: tr(language, 'Log in', 'ورود'),
    signUp: tr(language, 'Sign up', 'ثبت‌نام'),
    getStarted: tr(language, 'Get started', 'شروع کنید'),
    exploreDemo: tr(language, 'Explore demo', 'دیدن نمونه'),
    openMenu: tr(language, 'Open menu', 'باز کردن منو'),
    closeMenu: tr(language, 'Close menu', 'بستن منو'),
    switchToDark: tr(language, 'Switch to dark mode', 'حالت تیره'),
    switchToLight: tr(language, 'Switch to light mode', 'حالت روشن'),
    switchToPersian: tr(language, 'Switch language to Persian', 'تغییر زبان به فارسی'),
    switchToEnglish: tr(language, 'Switch language to English', 'تغییر زبان به انگلیسی'),
    skip: tr(language, 'Skip to content', 'رفتن به محتوا'),

    heroEyebrow: tr(language, 'Project management for teams', 'مدیریت پروژه برای تیم‌ها'),
    heroLead: tr(language, 'Work together.', 'با هم کار کنید.'),
    heroAccent: tr(language, 'Move forward.', 'به جلو بروید.'),
    heroBody: tr(
      language,
      'Plan projects, organize tasks, and follow progress in one workspace. KarBoard keeps boards, sprints, and team updates together so everyone can see what matters next.',
      'پروژه‌ها را برنامه‌ریزی کنید، وظیفه‌ها را مرتب کنید و پیشرفت را در یک فضای کار دنبال کنید. کاربورد بردها، اسپرینت‌ها و به‌روزرسانی‌های تیم را کنار هم نگه می‌دارد تا همه کار بعدی را ببینند.',
    ),
    previewLabel: tr(language, 'KarBoard product preview', 'پیش‌نمایش محصول کاربورد'),

    productEyebrow: tr(language, 'The product', 'محصول'),
    productTitle: tr(
      language,
      'Bring projects, tasks, and progress into one place.',
      'پروژه‌ها، وظیفه‌ها و پیشرفت را در یک جا جمع کنید.',
    ),
    productBody: tr(
      language,
      'KarBoard is a shared workspace for organizing projects, moving tasks forward, and reviewing each sprint. The previews on this page use the same interface your team uses, filled with sample data.',
      'کاربورد فضای کار مشترکی برای مرتب‌کردن پروژه‌ها، پیشبرد وظیفه‌ها و مرور هر اسپرینت است. پیش‌نمایش‌های این صفحه همان رابطی هستند که تیم استفاده می‌کند و با داده نمونه پر شده‌اند.',
    ),

    workspaceEyebrow: tr(language, 'Workspaces and boards', 'فضاهای کار و بردها'),
    workspaceTitle: tr(
      language,
      'Keep every project in one place.',
      'هر پروژه را در یک جا نگه دارید.',
    ),
    workspaceBody: tr(
      language,
      'Give each team a workspace, then open the boards that belong to it. Recent work, starred boards, and shortcuts stay close so people can return to the right project quickly.',
      'برای هر تیم یک فضای کار بسازید و بردهای همان فضا را باز کنید. کارهای اخیر، بردهای ستاره‌دار و میانبرها نزدیک می‌مانند تا افراد سریع به پروژه درست برگردند.',
    ),
    workspacePoint1Title: tr(
      language,
      'Organize work by workspace',
      'کار را بر اساس فضای کار مرتب کنید',
    ),
    workspacePoint1Body: tr(
      language,
      'Keep related boards together instead of scattering projects across separate places.',
      'بردهای مرتبط را کنار هم نگه دارید تا پروژه‌ها در جاهای جدا پخش نشوند.',
    ),
    workspacePoint2Title: tr(
      language,
      'Move between boards quickly',
      'سریع بین بردها جابه‌جا شوید',
    ),
    workspacePoint2Body: tr(
      language,
      'Open recent boards, star the ones you revisit, and see how many boards each workspace holds.',
      'بردهای اخیر را باز کنید، موارد پرکاربرد را ستاره‌دار کنید و تعداد بردهای هر فضای کار را ببینید.',
    ),
    workspacePoint3Title: tr(
      language,
      'Start from a shared overview',
      'از یک نمای مشترک شروع کنید',
    ),
    workspacePoint3Body: tr(
      language,
      'The home view shows workspaces, boards, and shortcuts in one place.',
      'نمای خانه فضاهای کار، بردها و میانبرها را در یک جا نشان می‌دهد.',
    ),
    workspacePreviewLabel: tr(language, 'KarBoard workspace preview', 'پیش‌نمایش فضای کار کاربورد'),

    tasksEyebrow: tr(language, 'Task management', 'مدیریت وظیفه'),
    tasksTitle: tr(
      language,
      'See the bigger picture of your work.',
      'تصویر بزرگ‌تری از کار ببینید.',
    ),
    tasksBody: tr(
      language,
      'Organize tasks into clear workflows, understand what is in progress, and help your team keep every project moving forward.',
      'وظیفه‌ها را در جریان کار مشخص بچینید، کارهای در دست انجام را ببینید و به تیم کمک کنید هر پروژه جلو برود.',
    ),
    tasksPoint1Title: tr(language, 'Keep ownership visible', 'مسئولیت را آشکار نگه دارید'),
    tasksPoint1Body: tr(
      language,
      'Assign people, set priorities, and add due dates so responsibility stays clear.',
      'افراد را تعیین کنید، اولویت بگذارید و موعد اضافه کنید تا مسئولیت روشن بماند.',
    ),
    tasksPoint2Title: tr(language, 'Break work into checklists', 'کار را به چک‌لیست بشکنید'),
    tasksPoint2Body: tr(
      language,
      'Track the smaller steps that turn a task from planned to done.',
      'گام‌های کوچک‌تری را دنبال کنید که وظیفه را از برنامه‌ریزی به انجام می‌رسانند.',
    ),
    tasksPoint3Title: tr(
      language,
      'Keep discussion with the task',
      'گفتگو را کنار وظیفه نگه دارید',
    ),
    tasksPoint3Body: tr(
      language,
      'Comments and attachments stay on the card, next to the details the team needs.',
      'دیدگاه‌ها و پیوست‌ها روی کارت می‌مانند، کنار جزئیاتی که تیم لازم دارد.',
    ),
    tasksPreviewLabel: tr(language, 'KarBoard task preview', 'پیش‌نمایش وظیفه کاربورد'),

    sprintsEyebrow: tr(language, 'Sprints', 'اسپرینت‌ها'),
    sprintsTitle: tr(
      language,
      'Plan a focused sprint, then follow it through.',
      'اسپرینت متمرکز بچینید و تا پایان دنبال کنید.',
    ),
    sprintsBody: tr(
      language,
      'Agile teams can group work into a timed cycle, watch story-point progress, and see how much of the sprint is already complete.',
      'تیم‌های اجایل می‌توانند کار را در یک چرخه زمان‌دار جمع کنند، پیشرفت امتیازها را ببینند و بدانند چه مقدار از اسپرینت تمام شده است.',
    ),
    sprintsPoint1Title: tr(language, 'Set the cycle', 'چرخه را مشخص کنید'),
    sprintsPoint1Body: tr(
      language,
      'Each sprint has a duration, status, and board context.',
      'هر اسپرینت مدت، وضعیت و زمینه برد دارد.',
    ),
    sprintsPoint2Title: tr(language, 'Watch capacity and progress', 'ظرفیت و پیشرفت را ببینید'),
    sprintsPoint2Body: tr(
      language,
      'Completed points, remaining work, and the day count stay visible.',
      'امتیازهای تمام‌شده، کار باقی‌مانده و شمار روزها در دید می‌مانند.',
    ),
    sprintsPoint3Title: tr(language, 'Keep the team aligned', 'تیم را هم‌راستا نگه دارید'),
    sprintsPoint3Body: tr(
      language,
      'Sprint metrics give everyone the same view of what is done and what is left.',
      'معیارهای اسپرینت به همه یک نمای مشترک از کار انجام‌شده و باقی‌مانده می‌دهند.',
    ),
    sprintPreviewLabel: tr(language, 'KarBoard sprint preview', 'پیش‌نمایش اسپرینت کاربورد'),
    sprintPreviewDescription: tr(
      language,
      'Sample sprint for the Acme Core Engine board.',
      'اسپرینت نمونه برای برد Acme Core Engine.',
    ),

    burndownEyebrow: tr(language, 'Burndown', 'برن‌داون'),
    burndownTitle: tr(
      language,
      'Track remaining work as the sprint moves.',
      'با پیش رفتن اسپرینت، کار باقی‌مانده را دنبال کنید.',
    ),
    burndownBody: tr(
      language,
      'A burndown chart shows whether the team is finishing work at a steady pace. Daily reports and remaining points make delays easier to spot.',
      'نمودار برن‌داون نشان می‌دهد تیم با چه آهنگی کار را تمام می‌کند. گزارش روزانه و امتیازهای باقی‌مانده تأخیر را زودتر آشکار می‌کنند.',
    ),
    burndownPoint1Title: tr(language, 'See remaining work', 'کار باقی‌مانده را ببینید'),
    burndownPoint1Body: tr(
      language,
      'Compare ideal progress with the work still open.',
      'پیشرفت ایده‌آل را با کار هنوز باز مقایسه کنید.',
    ),
    burndownPoint2Title: tr(language, 'Review daily reporting', 'گزارش روزانه را مرور کنید'),
    burndownPoint2Body: tr(
      language,
      'Log completed and estimated effort for each day.',
      'تلاش انجام‌شده و برآوردی هر روز را ثبت کنید.',
    ),
    burndownPoint3Title: tr(language, 'Follow member contributions', 'سهم اعضا را دنبال کنید'),
    burndownPoint3Body: tr(
      language,
      'Filter the chart and contribution log by person when you need a closer look.',
      'وقتی نگاه دقیق‌تری لازم است، نمودار و گزارش سهم را بر اساس فرد فیلتر کنید.',
    ),
    burndownPreviewLabel: tr(language, 'KarBoard burndown preview', 'پیش‌نمایش برن‌داون کاربورد'),

    collaborationEyebrow: tr(language, 'Team collaboration', 'همکاری تیمی'),
    collaborationTitle: tr(language, 'Keep everyone in the loop.', 'همه را در جریان نگه دارید.'),
    collaborationBody: tr(
      language,
      'Notifications and activity logs help the team notice invitations, assignments, comments, and board changes without hunting through every card.',
      'اعلان‌ها و گزارش فعالیت به تیم کمک می‌کنند دعوت‌ها، تخصیص‌ها، دیدگاه‌ها و تغییرهای برد را بدون گشتن در همه کارت‌ها ببینند.',
    ),
    collaborationPoint1Title: tr(
      language,
      'Catch important updates',
      'به‌روزرسانی‌های مهم را بگیرید',
    ),
    collaborationPoint1Body: tr(
      language,
      'Unread notifications highlight invitations, assignments, and comments.',
      'اعلان‌های خوانده‌نشده دعوت‌ها، تخصیص‌ها و دیدگاه‌ها را مشخص می‌کنند.',
    ),
    collaborationPoint2Title: tr(language, 'Review board activity', 'فعالیت برد را مرور کنید'),
    collaborationPoint2Body: tr(
      language,
      'Activity logs record meaningful changes for board owners and admins.',
      'گزارش فعالیت تغییرهای معنادار را برای مالک و مدیر برد ثبت می‌کند.',
    ),
    collaborationPoint3Title: tr(
      language,
      'Work with the same roster',
      'با همان فهرست اعضا کار کنید',
    ),
    collaborationPoint3Body: tr(
      language,
      'Invite members, see collaborators, and keep board roles visible.',
      'اعضا را دعوت کنید، همکاران را ببینید و نقش‌های برد را آشکار نگه دارید.',
    ),
    collaborationPreviewLabel: tr(
      language,
      'KarBoard collaboration preview',
      'پیش‌نمایش همکاری کاربورد',
    ),

    retrospectiveEyebrow: tr(language, 'Retrospective', 'بازنگری'),
    retrospectiveTitle: tr(
      language,
      'Every sprint is a chance to improve.',
      'هر اسپرینت فرصتی برای بهتر شدن است.',
    ),
    retrospectiveBody: tr(
      language,
      'After the work is done, the team can share what went well, name the challenges, and agree on how the next sprint should change.',
      'پس از پایان کار، تیم می‌تواند موفقیت‌ها را بگوید، چالش‌ها را نام ببرد و روی تغییر اسپرینت بعد توافق کند.',
    ),
    retrospectivePoint1Title: tr(
      language,
      'Share feedback in the open',
      'بازخورد را آشکار به اشتراک بگذارید',
    ),
    retrospectivePoint1Body: tr(
      language,
      'Cards capture successes, problems, and improvement ideas.',
      'کارت‌ها موفقیت‌ها، مشکل‌ها و ایده‌های بهبود را ثبت می‌کنند.',
    ),
    retrospectivePoint2Title: tr(language, 'Include quieter voices', 'صداهای آرام‌تر را هم بشنوید'),
    retrospectivePoint2Body: tr(
      language,
      'Anonymous feedback lets people speak without attaching a name.',
      'بازخورد ناشناس به افراد اجازه می‌دهد بدون نام نظر بدهند.',
    ),
    retrospectivePoint3Title: tr(
      language,
      'Turn review into action',
      'مرور را به اقدام تبدیل کنید',
    ),
    retrospectivePoint3Body: tr(
      language,
      'Comments, reactions, and manager review keep the discussion useful.',
      'دیدگاه‌ها، واکنش‌ها و بررسی مدیر گفتگو را مفید نگه می‌دارند.',
    ),
    retrospectivePreviewLabel: tr(
      language,
      'KarBoard retrospective preview',
      'پیش‌نمایش بازنگری کاربورد',
    ),

    faqEyebrow: tr(language, 'FAQ', 'پرسش‌ها'),
    faqTitle: tr(language, 'Questions teams ask first.', 'پرسش‌هایی که تیم‌ها اول می‌پرسند.'),
    faqBody: tr(
      language,
      'Short answers based on the KarBoard workspace, boards, sprints, and collaboration tools.',
      'پاسخ‌های کوتاه بر اساس فضای کار، بردها، اسپرینت‌ها و ابزارهای همکاری کاربورد.',
    ),
    faq1Q: tr(language, 'What is KarBoard?', 'کاربورد چیست؟'),
    faq1A: tr(
      language,
      'KarBoard is a shared workspace for organizing projects, managing tasks, running sprints, and keeping the team informed.',
      'کاربورد فضای کار مشترکی برای مرتب‌کردن پروژه‌ها، مدیریت وظیفه‌ها، اجرای اسپرینت و در جریان گذاشتن تیم است.',
    ),
    faq2Q: tr(
      language,
      'Can I manage multiple workspaces and boards?',
      'می‌توانم چند فضای کار و برد را مدیریت کنم؟',
    ),
    faq2A: tr(
      language,
      'Yes. Teams can keep more than one workspace, open the boards inside each workspace, and star the boards they return to.',
      'بله. تیم‌ها می‌توانند بیش از یک فضای کار داشته باشند، بردهای هر فضا را باز کنند و بردهای پرکاربرد را ستاره‌دار کنند.',
    ),
    faq3Q: tr(
      language,
      'Does KarBoard support Agile and Scrum workflows?',
      'آیا کاربورد از جریان کار اجایل و اسکرام پشتیبانی می‌کند؟',
    ),
    faq3A: tr(
      language,
      'Yes. Boards use workflow lists, and teams can plan sprints with dates, story points, and progress.',
      'بله. بردها از فهرست‌های جریان کار استفاده می‌کنند و تیم‌ها می‌توانند اسپرینت را با تاریخ، امتیاز و پیشرفت برنامه‌ریزی کنند.',
    ),
    faq4Q: tr(language, 'Can I track sprint progress?', 'می‌توانم پیشرفت اسپرینت را دنبال کنم؟'),
    faq4A: tr(
      language,
      'Yes. Sprint metrics show completed and remaining points, and the burndown chart tracks remaining work by day.',
      'بله. معیارهای اسپرینت امتیازهای تمام‌شده و باقی‌مانده را نشان می‌دهند و نمودار برن‌داون کار باقی‌مانده را روزبه‌روز دنبال می‌کند.',
    ),
    faq5Q: tr(
      language,
      'Can I collaborate with team members?',
      'می‌توانم با اعضای تیم همکاری کنم؟',
    ),
    faq5A: tr(
      language,
      'Yes. Members can be invited to a board, comment on tasks, receive notifications, and review activity when they have the right access.',
      'بله. اعضا را می‌توان به برد دعوت کرد، روی وظیفه‌ها دیدگاه گذاشت، اعلان گرفت و در صورت دسترسی مناسب فعالیت را مرور کرد.',
    ),
    faq6Q: tr(
      language,
      'Does KarBoard support Persian and English?',
      'آیا کاربورد از فارسی و انگلیسی پشتیبانی می‌کند؟',
    ),
    faq6A: tr(
      language,
      'Yes. The product supports both languages, including right-to-left layout for Persian.',
      'بله. محصول از هر دو زبان پشتیبانی می‌کند، از جمله چیدمان راست‌به‌چپ برای فارسی.',
    ),
    faq7Q: tr(
      language,
      'Can I explore the product without creating an account?',
      'می‌توانم بدون ساخت حساب محصول را ببینم؟',
    ),
    faq7A: tr(
      language,
      'Yes. Explore demo opens sample home, boards, sprint, burndown, and retrospective pages. Creating an account is needed for a real workspace.',
      'بله. دیدن نمونه صفحه‌های خانه، بردها، اسپرینت، فرسایش و بازنگری نمونه را باز می‌کند. برای فضای کار واقعی باید حساب ساخت.',
    ),

    ctaTitle: tr(language, "Bring your team's work together.", 'کار تیم را کنار هم بیاورید.'),
    ctaBody: tr(
      language,
      'From organizing projects to tracking progress and improving every sprint, KarBoard gives your team the tools to work with greater clarity.',
      'از مرتب‌کردن پروژه‌ها تا پیگیری پیشرفت و بهتر کردن هر اسپرینت، کاربورد ابزار کار با وضوح بیشتر را در اختیار تیم می‌گذارد.',
    ),

    footerBody: tr(
      language,
      'Project organization, task management, sprint tracking, and team collaboration in one workspace.',
      'سازمان‌دهی پروژه، مدیریت وظیفه، پیگیری اسپرینت و همکاری تیمی در یک فضای کار.',
    ),
    footerProduct: tr(language, 'Product', 'محصول'),
    footerAccount: tr(language, 'Account', 'حساب'),
    footerLanguage: tr(language, 'Language', 'زبان'),
    copyright: tr(language, 'KarBoard', 'کاربورد'),
  };
}

export type LandingCopy = ReturnType<typeof landingCopy>;
