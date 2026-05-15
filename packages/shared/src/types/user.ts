export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  instruments: string[];
  createdAt: Date;
}
