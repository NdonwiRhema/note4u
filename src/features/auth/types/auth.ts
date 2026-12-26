export type SubscriptionStatus = 'none' | 'active' | 'past_due' | 'canceled' | 'expired';
export type UserTierId = 'free' | 'starter' | 'creator' | 'plus' | 'studio';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  tokenBalance: number;
  reservedTokens: number;
  subscriptionStatus: SubscriptionStatus;
  tierId: UserTierId;
  activeProductId: string | null;
  activeSubscriptionId: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}
