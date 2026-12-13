import mongoose, { Schema, HydratedDocument } from 'mongoose';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export interface IUser {
  email: string;
  password: string;
  username: string;
  profileImage?: string;
  // One entry per logged-in device. Used for refresh token rotation.
  refreshTokens: string[];
}

export interface IUserMethods {
  comparePassword(candidate: string): Promise<boolean>;
}

export type UserDocument = HydratedDocument<IUser, IUserMethods>;

const userSchema = new Schema<IUser, mongoose.Model<IUser, {}, IUserMethods>, IUserMethods>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    username: { type: String, required: true, trim: true },
    profileImage: { type: String },
    refreshTokens: { type: [String], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      // Never send the password hash or the refresh tokens to the client.
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  },
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model<IUser, mongoose.Model<IUser, {}, IUserMethods>>('User', userSchema);
