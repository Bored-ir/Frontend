export type UserProfile = {
  id?: string;
  fullName: string;
  avatarUrl?: string;
  bio: string;
  skills: string[];
  memberSince: string;
  phoneNumber: string;
  resume: {
    fileName: string;
    uploaded: boolean;
    sizeBytes?: number;
    downloadUrl?: string;
  } | null;
};

/** Values submitted by the profile editor; files use separate multipart endpoints. */
export type ProfileEditValues = {
  fullName: string;
  bio: string;
  skills: string;
  avatarFile: File | null;
  resumeFile: File | null;
  avatarRemoved: boolean;
  resumeRemoved: boolean;
};

export type ProfileDialog = 'edit-profile' | 'change-password' | null;

export type SharedBoard = {
  id: string;
  name: string;
  iconId: number;
  sprintNumber: number;
};
