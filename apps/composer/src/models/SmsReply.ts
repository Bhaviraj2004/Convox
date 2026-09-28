import mongoose, { Schema, Document } from 'mongoose';

export interface ISmsReply extends Document {
  campaignId?: mongoose.Types.ObjectId;
  fromNumber: string;
  message: string;
  provider: string;
  receivedAt: Date;
}

const SmsReplySchema: Schema = new Schema({
  campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign' },
  fromNumber: { type: String, required: true },
  message: { type: String, required: true },
  provider: { type: String, required: true },
  receivedAt: { type: Date, default: Date.now }
});

export const SmsReplyModel = mongoose.model<ISmsReply>('SmsReply', SmsReplySchema);
