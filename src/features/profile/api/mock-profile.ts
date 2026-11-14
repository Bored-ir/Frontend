
import type { UserProfile } from '../types/profile';

/**
 * Temporary local fixture.
 * Replace with the profile API adapter when the backend is available.
 */
export const mockProfile: UserProfile = {
  id: 'user-001',
  fullName: 'Alex Morgan',
  bio: 'Computer engineering student passionate about software development, collaborative projects, and building practical solutions.',
  skills: ['Python', 'React', 'UI/UX Design', 'SQL', 'Git'],
  memberSince: 'October 2025',
  phoneNumber: '09123456789',
  resume: {
    fileName: 'Alex_Morgan_Resume.pdf',
    uploaded: true,
    sizeBytes: 248 * 1024,
  },
};
