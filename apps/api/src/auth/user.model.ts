/** The signed-in user's account, as GET /viewer returns it. */
export interface UserModel {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  twoFactorEnabled: boolean;
  createdAt: Date;
}
