import mongoose, { Schema, Document } from 'mongoose';

export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
export type PieceColor = 'white' | 'black';

export interface Piece {
  type: PieceType;
  color: PieceColor;
}

export interface Move {
  from: { row: number; col: number };
  to: { row: number; col: number };
  piece: Piece;
  captured?: Piece;
  timestamp: Date;
}

export interface IGame extends Document {
  _id: mongoose.Types.ObjectId;
  whitePlayer: mongoose.Types.ObjectId;
  blackPlayer: mongoose.Types.ObjectId;
  whitePlayerName: string;
  blackPlayerName: string;
  board: (Piece | null)[][];
  currentTurn: PieceColor;
  moves: Move[];
  status: 'active' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
  winner?: PieceColor;
  createdAt: Date;
  updatedAt: Date;
}

const PieceSchema = new Schema({
  type: {
    type: String,
    enum: ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'],
    required: true,
  },
  color: {
    type: String,
    enum: ['white', 'black'],
    required: true,
  },
}, { _id: false });

const MoveSchema = new Schema({
  from: {
    row: { type: Number, required: true },
    col: { type: Number, required: true },
  },
  to: {
    row: { type: Number, required: true },
    col: { type: Number, required: true },
  },
  piece: PieceSchema,
  captured: PieceSchema,
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const GameSchema = new Schema<IGame>({
  whitePlayer: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  blackPlayer: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  whitePlayerName: {
    type: String,
    required: true,
  },
  blackPlayerName: {
    type: String,
    required: true,
  },
  board: {
    type: [[PieceSchema]],
    required: true,
  },
  currentTurn: {
    type: String,
    enum: ['white', 'black'],
    default: 'white',
  },
  moves: [MoveSchema],
  status: {
    type: String,
    enum: ['active', 'checkmate', 'stalemate', 'draw', 'resigned', 'king_captured'],
    default: 'active',
  },
  winner: {
    type: String,
    enum: ['white', 'black'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Game || mongoose.model<IGame>('Game', GameSchema);
