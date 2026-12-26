export type MemberAvatarColors = {
  avatarColor?: string;
  avatarTextColor?: string;
};

/** Maps a roster DTO's snake_case color fields to avatar props, omitting empty values. */
export function rosterAvatarColors(member: {
  avatar_color?: string | null;
  avatar_text_color?: string | null;
}): MemberAvatarColors {
  return {
    ...(member.avatar_color ? { avatarColor: member.avatar_color } : {}),
    ...(member.avatar_text_color ? { avatarTextColor: member.avatar_text_color } : {}),
  };
}

/** Prefers the roster member's colors, falling back to any already-known colors. */
export function mergeMemberAvatarColors(
  existing: MemberAvatarColors | undefined,
  member: MemberAvatarColors | undefined,
): MemberAvatarColors {
  const avatarColor = member?.avatarColor ?? existing?.avatarColor;
  const avatarTextColor = member?.avatarTextColor ?? existing?.avatarTextColor;
  return {
    ...(avatarColor ? { avatarColor } : {}),
    ...(avatarTextColor ? { avatarTextColor } : {}),
  };
}
