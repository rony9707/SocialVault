export type AuthConfig = {
  publishableKey: string;
};

export type AuthLoginResponse = {
  message: string;
  authenticated: boolean;
};

export type Profile = {
  clerkId: string;
  fullName: string;
  imageUrl: string | null;
  primaryEmailAddress: { emailAddress: string } | null;
  createdAt: string | number | null;
  lastLogin: string | null;
};

export type ProfileResponse = {
  success: boolean;
  data: Profile;
};

export type LogoutResponse = {
  success: boolean;
  message: string;
};
