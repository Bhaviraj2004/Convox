import mongoose, { Schema, Document } from 'mongoose';

export interface ICampaign extends Document {
  name: string;
  platform: string;
  provider?: string;
  providerConfig?: string;
  message: string;
  metaToken?: string;
  adminId?: string;
  isTemplate: boolean;
  templateLanguage?: string;
  messageTag?: string;
  subject?: string;
  audioUrl?: string;
  status: string;
  scheduledAt?: Date;
  segmentId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignSchema: Schema = new Schema({
  name: { type: String, required: true },
  platform: { type: String, required: true },
  provider: { type: String },
  providerConfig: { type: String },
  message: { type: String, required: true },
  metaToken: { type: String },
  adminId: { type: String },
  isTemplate: { type: Boolean, default: false },
  templateLanguage: { type: String },
  messageTag: { type: String },
  subject: { type: String },
  audioUrl: { type: String },
  status: { type: String, default: 'pending' },
  scheduledAt: { type: Date },
  segmentId: { type: Schema.Types.ObjectId, ref: 'Segment' }
}, {
  timestamps: true
});

export const CampaignModel = mongoose.model<ICampaign>('Campaign', CampaignSchema);
