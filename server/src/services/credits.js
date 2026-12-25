import Subscription from '../models/Subscription.js';
import CustomError from '../utils/CustomError.js';

export const UNIT_PAISE = 1000;
export const MAX_CREDITS = 10000;
export const validQuantity = n => Number.isSafeInteger(n) && n >= 1 && n <= MAX_CREDITS;

export function interviewPrice(difficulty, duration) {
  if (!['easy', 'medium', 'hard'].includes(difficulty) ||
      !Number.isSafeInteger(duration) || duration < 1 || duration > 1440) {
    throw new CustomError('Invalid difficulty or interview length.', 400);
  }
  return difficulty === 'hard' || duration > 20 ? 3 : 2;
}

// Check and reserve in one MongoDB write, including concurrent requests.
export async function debit(userId, amount) {
  if (!validQuantity(amount)) throw new CustomError('Invalid debit.', 400);
  const wallet = await Subscription.findOneAndUpdate(
    { userId, creditsRemaining: { $gte: amount } },
    { $inc: { creditsRemaining: -amount } }, { new: true }
  );
  if (!wallet) throw new CustomError(`You need ${amount} credit${amount === 1 ? '' : 's'} to continue.`, 403);
  return wallet;
}

export function restore(userId, amount) {
  return Subscription.updateOne({ userId }, { $inc: { creditsRemaining: amount } });
}
