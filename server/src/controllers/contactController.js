import mongoose from 'mongoose';
import { validateContact } from '../../../shared/contact.mjs';
import ContactMessage from '../models/ContactMessage.js';
import User from '../models/User.js';

const statuses = ['open', 'resolved'];
const clean = value => typeof value === 'string' ? value.trim() : '';

export async function sendContact(req, res) {
  const { email, topic, message } = req.body || {};
  const fields = { email: clean(email), topic: clean(topic), message: clean(message) };
  const error = validateContact(fields);
  if (error) return res.status(400).json({ message: error });

  try {
    const { reference } = await ContactMessage.create(fields);
    res.status(201).json({ reference });
  } catch {
    res.status(503).json({ message: 'We could not save your message. Please try again later.' });
  }
}

// A role in a signed session can outlive the account's admin access.
export async function checkInboxAccess(req, res, next) {
  res.set('Cache-Control', 'no-store');
  try {
    if (!await User.exists({ _id: req.user.id, role: 'admin' })) {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  } catch {
    res.status(503).json({ message: 'Cannot check inbox access right now.' });
  }
}

export async function listContacts(req, res) {
  const { status = 'open', page = '1' } = req.query;
  if (!statuses.includes(status) || typeof page !== 'string' || !/^[1-9]\d{0,5}$/.test(page)) {
    return res.status(400).json({ message: 'Choose a valid status and page.' });
  }
  const limit = 15;
  try {
    const messages = await ContactMessage.find({ status }).sort({ createdAt: -1, _id: -1 })
      .skip((Number(page) - 1) * limit).limit(limit + 1).lean();
    res.json({ messages: messages.slice(0, limit), hasMore: messages.length > limit });
  } catch {
    res.status(503).json({ message: 'Cannot load the inbox right now.' });
  }
}

export async function updateContact(req, res) {
  const { status } = req.body || {};
  if (!statuses.includes(status) || !mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ message: 'Choose a valid message and status.' });
  }
  try {
    const result = await ContactMessage.updateOne({ _id: req.params.id }, { $set: { status } });
    if (!result.matchedCount) return res.status(404).json({ message: 'Message not found.' });
    res.json({ status });
  } catch {
    res.status(503).json({ message: 'Could not update this message.' });
  }
}
