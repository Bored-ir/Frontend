import { useId } from 'react';

import { cn } from '../../lib/cn';
import { glassPanelClass } from '../glass';
import { Tooltip } from '../overlays/Tooltip';
import { Button } from '../primitives/Button';
import { ProgressBar } from '../primitives/Progress';
import { SidebarIcon } from '../primitives/icons';
import { AppLink } from './AppLink';
import { SidebarProfile, SidebarWorkspace } from './SidebarControls';
import type { FloatingSidebarProps, SidebarLink } from './sidebar-types';
import './floating-sidebar.css';
import './sidebar-variants.css';
import './app-sidebar.css';

function NavigationLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: SidebarLink;
  active: boolean;
  collapsed: boolean;
  onNavigate: FloatingSidebarProps['onNavigate'];
}) {
  const link = (
    <a
      href={item.disabled ? undefined : item.href}
      aria-disabled={item.disabled || undefined}
      tabIndex={item.disabled ? -1 : undefined}
      className="sidebar-link"
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={(event) => {
        if (item.disabled) {
          event.preventDefault();
          return;
        }
        if (
          !onNavigate ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        onNavigate(item.id);
      }}
    >
      <span className="sidebar-link__icon">{item.icon}</span>
      {!collapsed && (
        <>
          <span className="sidebar-link__label">{item.label}</span>
          {item.badge && <span className="sidebar-link__badge">{item.badge}</span>}
        </>
      )}
    </a>
  );
  return collapsed ? (
    <Tooltip content={item.label} className="sidebar-link-tooltip">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

/** Controlled presentation only. The caller owns routes, capabilities and workspace/sprint data. */
export function FloatingSidebar({
  variant,
  footer,
  brand,
  groups,
  activeId,
  onNavigate,
  workspace,
  workspaceControl,
  profile,
  context,
  expanded = false,
  collapsed = variant === 'compact' && !expanded,
  onExpandedChange,
  labels,
  className,
}: FloatingSidebarProps) {
  const navigationId = useId();
  const brandContent = (
    <>
      <span className="sidebar-brand__mark">{brand.icon}</span>
      {!collapsed && (
        <span className="sidebar-brand__name" dir="ltr">
          {brand.name}
        </span>
      )}
    </>
  );
  return (
    <aside
      className={cn('floating-sidebar', variant === 'glass' && glassPanelClass, className)}
      data-variant={variant}
      data-collapsed={collapsed}
      aria-label={labels.navigation}
    >
      <div className="floating-sidebar__surface">
        {brand.href ? (
          <AppLink
            href={brand.href}
            className="sidebar-brand rounded-control focus-visible:outline-none focus-visible:shadow-focus"
            aria-label={brand.name}
          >
            {brandContent}
          </AppLink>
        ) : (
          <div className="sidebar-brand">{brandContent}</div>
        )}
        {workspaceControl}
        <SidebarWorkspace
          workspace={workspace}
          collapsed={collapsed}
          surface={variant === 'glass' ? 'glass' : 'solid'}
        />
        <nav id={navigationId} className="sidebar-navigation" aria-label={labels.navigation}>
          {groups.map((group) => (
            <div
              className="sidebar-group"
              key={group.id}
              role={variant === 'context' ? 'group' : undefined}
              aria-label={variant === 'context' ? group.label : undefined}
            >
              {variant === 'context' && <p className="sidebar-group__label">{group.label}</p>}
              <div className="sidebar-group__links">
                {group.items.map((item) => (
                  <NavigationLink
                    key={item.id}
                    item={item}
                    active={item.id === activeId}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>
        {variant === 'context' && context && (
          <section className="sidebar-context" aria-label={context.eyebrow}>
            <p className="sidebar-eyebrow">{context.eyebrow}</p>
            <div className="sidebar-context__heading">
              <strong>
                <bdi>{context.title}</bdi>
              </strong>
              <span className="sidebar-context__status">{context.status}</span>
            </div>
            {context.progress && (
              <>
                <ProgressBar {...context.progress} />
                <p className="sidebar-context__detail">{context.progress.valueText}</p>
              </>
            )}
          </section>
        )}
        {variant === 'compact' && (
          <Tooltip
            content={collapsed ? labels.expand : labels.collapse}
            className="sidebar-expand-tooltip"
          >
            <Button
              variant="ghost"
              size={collapsed ? 'icon' : 'md'}
              aria-label={collapsed ? labels.expand : labels.collapse}
              aria-expanded={expanded}
              aria-controls={navigationId}
              disabled={!onExpandedChange}
              onClick={() => onExpandedChange?.(!expanded)}
            >
              <SidebarIcon className="size-4" />
              {!collapsed && labels.collapse}
            </Button>
          </Tooltip>
        )}
      </div>
      <div className="floating-sidebar__footer">
        {footer}
        <SidebarProfile
          profile={profile}
          collapsed={collapsed}
          surface={variant === 'glass' ? 'glass' : 'solid'}
        />
      </div>
    </aside>
  );
}
