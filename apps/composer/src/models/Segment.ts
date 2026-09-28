import mongoose, { Schema, Document } from 'mongoose';

export interface ISegment extends Document {
  name: string;
  contacts: mongoose.Types.ObjectId[];
  campaigns: mongoose.Types.ObjectId[];
}

const SegmentSchema: Schema = new Schema({
  name: { type: String, required: true },
  contacts: [{ type: Schema.Types.ObjectId, ref: 'Contact' }],
  campaigns: [{ type: Schema.Types.ObjectId, ref: 'Campaign' }]
});

export const SegmentModel = mongoose.model<ISegment>('Segment', SegmentSchema);
