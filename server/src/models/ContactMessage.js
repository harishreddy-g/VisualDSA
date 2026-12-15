import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { contactTopics, messageLimit, messageMinimum } from '../../../shared/contact.mjs';

const contactSchema = new mongoose.Schema({
  reference: { type: String, unique: true, default: () => randomBytes(6).toString('hex').toUpperCase() },
  email: { type: String, required: true, maxlength: 254 },
  topic: { type: String, required: true, enum: Object.keys(contactTopics) },
  message: { type: String, required: true, minlength: messageMinimum, maxlength: messageLimit },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
}, { timestamps: true });

contactSchema.index({ status: 1, createdAt: -1, _id: -1 });

export default mongoose.model('ContactMessage', contactSchema);
