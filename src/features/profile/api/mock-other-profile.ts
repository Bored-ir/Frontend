import type { SharedBoard, UserProfile } from '../types/profile';

export const mockOtherProfiles: Record<string, UserProfile> = {
  'jordan-lee': {
    id: 'user-002',
    fullName: 'Jordan Lee',
    bio: 'Frontend developer interested in collaborative software projects and creating intuitive user experiences.',
    skills: ['React', 'TypeScript', 'Figma', 'Git'],
    memberSince: 'March 2024',
    phoneNumber: '09123456780',
    resume: {
      fileName: 'Jordan_Lee_Resume.pdf',
      uploaded: true,
      sizeBytes: 312 * 1024,
    },
  },
};

export const mockSharedBoards: SharedBoard[] = [
  { id: 'software-engineering', name: 'Software Engineering', sprintNumber: 4 },
  { id: 'api-development', name: 'API Development', sprintNumber: 2 },
];
