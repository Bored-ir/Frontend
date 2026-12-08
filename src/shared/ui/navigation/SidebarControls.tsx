import type { UiSurface } from '../glass';
import { DropdownMenu } from '../overlays/DropdownMenu';
import { Avatar } from '../primitives/Avatar';
import { Button } from '../primitives/Button';
import { ChevronDownIcon, MoreIcon } from '../primitives/icons';
import type { FloatingSidebarProps } from './sidebar-types';

export function SidebarWorkspace({
  workspace,
  collapsed,
  surface = 'solid',
}: {
  workspace: FloatingSidebarProps['workspace'];
  collapsed: boolean;
  surface?: UiSurface;
}) {
  return (
    <DropdownMenu
      label={workspace.menuLabel ?? `${workspace.label}: ${workspace.name}`}
      className="sidebar-workspace-menu"
      align="start"
      items={workspace.items}
      trigger={
        <Button
          variant="ghost"
          surface={surface}
          className="sidebar-workspace"
          title={workspace.menuLabel}
        >
          <span className="sidebar-workspace__icon">{workspace.icon}</span>
          {!collapsed && (
            <>
              <span className="sidebar-workspace__copy">
                <span className="sidebar-eyebrow">
                  <bdi>{workspace.label}</bdi>
                </span>
                <span className="sidebar-workspace__name">
                  <bdi>{workspace.name}</bdi>
                </span>
              </span>
              <ChevronDownIcon className="size-3.5 shrink-0 text-text-muted" />
            </>
          )}
        </Button>
      }
    />
  );
}

export function SidebarProfile({
  profile,
  collapsed,
  surface = 'solid',
}: {
  profile: FloatingSidebarProps['profile'];
  collapsed: boolean;
  surface?: UiSurface;
}) {
  const profileContent = (
    <>
      <Avatar
        name={profile.name}
        {...(profile.avatarSrc ? { src: profile.avatarSrc } : {})}
        className="sidebar-profile__avatar"
      />
      {!collapsed && (
        <>
          <span className="sidebar-profile__copy">
            <span className="sidebar-profile__name">
              <bdi>{profile.name}</bdi>
            </span>
            {profile.description && (
              <span className="sidebar-profile__description">
                <bdi>{profile.description}</bdi>
              </span>
            )}
          </span>
          {profile.menuEnabled !== false && (
            <MoreIcon className="size-4 shrink-0 text-text-muted" />
          )}
        </>
      )}
    </>
  );
  const trigger =
    profile.menuEnabled === false ? (
      <div
        className="sidebar-profile flex items-center bg-glass-field/70 text-text transition-colors"
        role="group"
        aria-label={profile.menuLabel}
      >
        {profileContent}
      </div>
    ) : (
      <Button variant="ghost" surface={surface} className="sidebar-profile">
        {profileContent}
      </Button>
    );

  if (profile.menuEnabled === false) return trigger;

  return (
    <DropdownMenu
      label={profile.menuLabel}
      className="sidebar-profile-menu"
      align="start"
      items={profile.items}
      trigger={trigger}
    />
  );
}
