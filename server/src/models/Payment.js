import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  razorpayOrderId: {
    type: String,
    required: true,
  },
  razorpayPaymentId: {
    type: String,
    default: '',
  },
  credits: { type: Number, min: 1 },
  gatewayKeyId: String,
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  status: {
    type: String,
    enum: ['pending', 'success', 'failed'],
    default: 'pending',
  },
  planType: {
    type: String,
    required: true,
  },

  invoiceUrl: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

paymentSchema.index({ razorpayOrderId: 1 }, { unique: true, partialFilterExpression: { credits: { $exists: true } } });
paymentSchema.index({ razorpayPaymentId: 1 }, { unique: true, partialFilterExpression: { credits: { $exists: true }, razorpayPaymentId: { $gt: '' } } });

paymentSchema.index({ userId: 1, planType: 1 }, { unique: true, partialFilterExpression: { planType: 'demo' } });

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
