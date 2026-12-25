export interface ReadByStatus {
  user_email: string;
  user_name?: string;
  seen_at?: string;
}

export interface Message {
  id: string;
  sender: 'USER' | 'ADMIN';
  senderEmail?: string;
  senderName?: string;
  senderDesignation?: string;
  text: string;
  timestamp: string;
  read_by?: ReadByStatus[];
}

export interface PauseAuditEntry {
  id: string;
  action: 'PAUSED' | 'RESUMED';
  actor_profile_id: string;
  actor_name?: string;
  actor_email?: string;
  actor_avatar_url?: string | null;
  actor_designation?: string | null;
  reason?: string | null;
  created_at: string;
}

export interface Thread {
  id: string;
  profileId?: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  role: string;
  designation?: string;
  avatarUrl?: string;
  messagingPaused?: boolean;
  messagingPausedReason?: string | null;
  messagingPausedAt?: string | null;
  messagingPausedBy?: string | null;
  messagingResumedAt?: string | null;
  messagingResumedBy?: string | null;
  createdAt?: string;
  inviteSentAt?: string;
  unreadCount: number;
  lastMessage: string;
  lastMessageTime: string;
  messages: Message[];
}

export interface AdminMessagesProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  isSearchOpen?: boolean;
  activeThreadId?: string | null;
  onSelectThread?: (id: string | null, thread?: Thread | null) => void;
  onNavigateToTab?: (tabName: 'customers' | 'ambassadors' | 'staff', userId?: string) => void;
}
