import mongoose from 'mongoose';
import { lessonProgressFields } from '../../../shared/lessonProgressFields.mjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  streak: { type: Number, default: 0 },
  progress: { type: Number, default: 0 },
  bookmarks: [{ type: String }],
  ...Object.fromEntries(Object.values(lessonProgressFields).map((field) => [field, { type: Boolean, default: false }])),
  resetToken: { type: String, default: '' },
  resetTokenExpiry: { type: Date, default: null },
  emailVerified: { type: Boolean, default: false },
  verificationCodeHash: { type: String, default: '' },
  verificationCodeExpiry: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
