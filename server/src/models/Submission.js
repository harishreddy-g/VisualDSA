import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  language: { type: String, required: true },
  code: { type: String, required: true },
  status: { type: String, enum: ['Accepted', 'Wrong Answer', 'Pending', 'Compile Error', 'Runtime Error', 'Time Limit Exceeded'], default: 'Pending' },
}, { timestamps: true });

submissionSchema.index({ userId: 1, status: 1, createdAt: -1 });

submissionSchema.index({ problemId: 1, status: 1, createdAt: -1, userId: 1 });

export default mongoose.model('Submission', submissionSchema);
