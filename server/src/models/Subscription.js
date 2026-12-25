import mongoose from 'mongoose';

// Retain the original collection so existing balances carry over.
const walletSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  creditsRemaining: { type: Number, default: 5, min: 0 },
  totalCreditsEverPurchased: { type: Number, default: 0 },
  demoOrderId: { type: String, select: false },
  appliedOrders: { type: [String], select: false, default: undefined },
}, { timestamps: true });

export default mongoose.model('Subscription', walletSchema);
