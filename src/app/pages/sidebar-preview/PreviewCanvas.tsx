import { AvatarGroup } from '../../../shared/ui/primitives/Avatar';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { TaskCard } from '../../../shared/ui/primitives/TaskCard';
import { BoardIcon, CalendarIcon, ChevronRightIcon } from '../../../shared/ui/primitives/icons';
import { previewLinks, type previewWorkspaces } from './preview-data';

const columns = [
  {
    title: 'To do',
    persian: 'برای انجام',
    tone: 'todo',
    tasks: [
      {
        id: 'KB-24',
        title: 'Refine workspace navigation',
        persian: 'بهبود ناوبری فضای کاری',
        tag: 'Design',
        comments: 2,
      },
      {
        id: 'KB-25',
        title: 'Review empty states',
        persian: 'بررسی حالت‌های خالی',
        tag: 'Product',
        comments: 1,
      },
    ],
  },
  {
    title: 'In progress',
    persian: 'در دست انجام',
    tone: 'doing',
    tasks: [
      {
        id: 'KB-21',
        title: 'Build shared components',
        persian: 'ساخت اجزای مشترک',
        tag: 'Frontend',
        comments: 4,
      },
    ],
  },
  {
    title: 'In review',
    persian: 'برای بررسی',
    tone: 'review',
    tasks: [
      {
        id: 'KB-18',
        title: 'Check keyboard navigation',
        persian: 'بررسی ناوبری با صفحه‌کلید',
        tag: 'Accessibility',
        comments: 3,
      },
    ],
  },
  {
    title: 'Done',
    persian: 'تمام‌شده',
    tone: 'done',
    tasks: [
      {
        id: 'KB-12',
        title: 'Define color tokens',
        persian: 'تعریف رنگ‌های طراحی',
        tag: 'Design',
        comments: 2,
      },
    ],
  },
] as const;

/** Read-only scene, deliberately without product actions or fabricated chart observations. */
export function PreviewCanvas({
  view,
  workspace,
  rtl,
}: {
  view: string;
  workspace: (typeof previewWorkspaces)[number];
  rtl: boolean;
}) {
  const selected = previewLinks.find((link) => link.id === view) ?? previewLinks[2];
  return (
    <section
      className="sidebar-canvas"
      aria-label={rtl ? 'محتوای نمونه' : 'Sample workspace content'}
    >
      <div className="canvas-breadcrumb">
        <span>{workspace.name}</span>
        <ChevronRightIcon className="size-3 rtl:rotate-180" />
        <span>{rtl ? selected.persian : selected.label}</span>
      </div>
      <div className="canvas-heading">
        <div>
          <p className="studio-eyebrow">{rtl ? 'پروژهٔ نمونه' : 'YOUR WORKSPACE'}</p>
          <h2>{rtl ? selected.persian : selected.label}</h2>
          <p>
            {rtl
              ? 'فضایی برای تمرکز، برنامه‌ریزی و همکاری.'
              : 'Good work starts with a little clarity.'}
          </p>
        </div>
        <AvatarGroup
          people={[{ name: 'Sarah Chen' }, { name: 'Alex Morgan' }, { name: 'Aria Chen' }]}
        />
      </div>
      <div className="canvas-viewbar">
        <span className="canvas-viewbar__active">
          <BoardIcon className="size-4" />
          {rtl ? 'نمای پروژه' : 'Project view'}
        </span>
        <span>
          <CalendarIcon className="size-3.5" />
          <bdi>{workspace.sprint}</bdi>
        </span>
      </div>
      {view === 'board' ? (
        <div className="canvas-board">
          {columns.map((column) => (
            <section
              className="canvas-column"
              key={column.tone}
              aria-label={rtl ? column.persian : column.title}
            >
              <div className="canvas-column__heading">
                <Badge tone={column.tone}>{rtl ? column.persian : column.title}</Badge>
                <span>{column.tasks.length}</span>
              </div>
              {column.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  taskId={task.id}
                  title={rtl ? task.persian : task.title}
                  tags={[{ label: task.tag }]}
                  commentCount={task.comments}
                  people={[{ name: 'Sarah Chen' }]}
                  className="canvas-task"
                />
              ))}
            </section>
          ))}
        </div>
      ) : (
        <div className="canvas-placeholder">
          <selected.icon className="size-7 text-secondary" />
          <h3>{rtl ? selected.persian : selected.label}</h3>
          <p>
            {rtl
              ? 'این نما فقط برای بررسی طراحی ناوبری است. صفحهٔ محصول و اتصال به سرور هنوز پیاده‌سازی نشده‌اند.'
              : 'Navigation selected. This design preview has no connected product page or backend.'}
          </p>
          <span>
            <bdi>{workspace.name}</bdi> · <bdi>{workspace.sprint}</bdi>
          </span>
        </div>
      )}
      <div className="canvas-note">
        <span className="canvas-note__dot" />
        {rtl ? 'داده‌های نمونه · فقط پیش‌نمایش طراحی' : 'Sample data · Design preview only'}
      </div>
    </section>
  );
}
