export type RetrospectiveRole = 'owner' | 'developer';
export type DeveloperAccessMode = 'disable' | 'view' | 'edit';
export type RetrospectivePageState = 'normal' | 'empty' | 'loading' | 'forbidden';
export type RetrospectiveLanguage = 'en' | 'fa';
export type CardApproval = 'pending' | 'accepted' | 'rejected';
export type Reaction = 'like' | 'dislike' | null;
export type ReactionKind = Exclude<Reaction, null>;

export type RetrospectiveReactionUser = {
  id: string;
  name: string;
};

export type RetrospectiveUser = {
  id: string;
  name: string;
  role: RetrospectiveRole;
  jobTitle: string;
};

export type RetrospectiveCard = {
  id: string;
  author: RetrospectiveUser;
  content: string;
  createdLabel:
    'twoHoursAgo' | 'oneDayAgo' | 'twoDaysAgo' | 'threeHoursAgo' | 'fourHoursAgo' | 'justNow';
  anonymous?: boolean;
  isListCreatorComment?: boolean;
  likes: number;
  dislikes: number;
  approval: CardApproval;
  visibleToDevelopers: boolean;
  reactions: Partial<Record<RetrospectiveRole, Reaction>>;
  reactionUsers: Record<ReactionKind, RetrospectiveReactionUser[]>;
};

export type RetrospectiveColumn = {
  id: string;
  title: string;
  cards: RetrospectiveCard[];
};

export type Sprint = {
  id: string;
  name: string;
  dateLabel: string;
  status: 'active' | 'completed';
};

export type PreviewConfiguration = {
  theme: 'light' | 'dark';
  role: RetrospectiveRole;
  pageState: RetrospectivePageState;
  language: RetrospectiveLanguage;
};
