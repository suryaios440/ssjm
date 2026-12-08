import type { User } from 'firebase/auth';

export type AuthDestination = 'business-setup' | 'add-customer' | 'home' | 'customer-details';

export type AuthState = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  onboardingLoading: boolean;
  destination: AuthDestination | null;
  onboardingError: string;
  refreshOnboarding: () => Promise<void>;
  continueToFirstCustomer: () => void;
  finishFirstCustomer: () => void;
  viewCustomerDetails: () => void;
};
