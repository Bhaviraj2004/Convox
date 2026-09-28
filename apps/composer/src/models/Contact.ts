import mongoose, { Schema, Document } from 'mongoose';

export interface IContact extends Document {
  phone?: string;
  email?: string;
  lineId?: string;
  firstName?: string;
  lastName?: string;
  isOptedOut: boolean;
  segments: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const ContactSchema: Schema = new Schema({
  phone: { type: String, unique: true, sparse: true },
  email: { type: String, unique: true, sparse: true },
  lineId: { type: String, unique: true, sparse: true },
  firstName: { type: String },
  lastName: { type: String },
  isOptedOut: { type: Boolean, default: false },
  segments: [{ type: Schema.Types.ObjectId, ref: 'Segment' }],
  createdAt: { type: Date, default: Date.now }
});

export const ContactModel = mongoose.model<IContact>('Contact', ContactSchema);
