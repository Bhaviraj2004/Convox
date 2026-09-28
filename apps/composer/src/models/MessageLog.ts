import mongoose, { Schema, Document } from 'mongoose';

export interface IMessageLog extends Document {
  campaignId: mongoose.Types.ObjectId;
  contact: string;
  status: string;
  error?: string;
  ivrResponse?: string;
  duration?: number;
  providerId?: string;
  createdAt: Date;
}

const MessageLogSchema: Schema = new Schema({
  campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true },
  contact: { type: String, required: true },
  status: { type: String, required: true },
  error: { type: String },
  ivrResponse: { type: String },
  duration: { type: Number },
  providerId: { type: String },
  createdAt: { type: Date, default: Date.now }
});

export const MessageLogModel = mongoose.model<IMessageLog>('MessageLog', MessageLogSchema);
