import mongoose, { Schema, Document } from 'mongoose';

export interface IGameRequest extends Document {
  _id: mongoose.Types.ObjectId;
  playerId: mongoose.Types.ObjectId;
  playerName: string;
  status: 'pending' | 'accepted' | 'cancelled';
  createdAt: Date;
}

const GameRequestSchema = new Schema<IGameRequest>({
  playerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  playerName: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'cancelled'],
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.GameRequest || mongoose.model<IGameRequest>('GameRequest', GameRequestSchema);
