import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    balance: { type: Number, default: 1000, min: 0 },
    isAdmin: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export function toPublicUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    balance: user.balance,
    isAdmin: user.isAdmin,
  };
}

export default mongoose.model("User", userSchema);
