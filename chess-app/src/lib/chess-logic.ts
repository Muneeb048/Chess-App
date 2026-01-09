// Chess game logic implementation with basic rules

export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
export type PieceColor = 'white' | 'black';

export interface Piece {
  type: PieceType;
  color: PieceColor;
}

export interface Position {
  row: number;
  col: number;
}

export type Board = (Piece | null)[][];

// Unicode chess piece symbols
export const PIECE_SYMBOLS: Record<PieceColor, Record<PieceType, string>> = {
  white: {
    king: '♔',
    queen: '♕',
    rook: '♖',
    bishop: '♗',
    knight: '♘',
    pawn: '♙',
  },
  black: {
    king: '♚',
    queen: '♛',
    rook: '♜',
    bishop: '♝',
    knight: '♞',
    pawn: '♟',
  },
};

// Create initial chess board setup
export function createInitialBoard(): Board {
  const board: Board = Array(8).fill(null).map(() => Array(8).fill(null));

  // Set up black pieces (top of board - rows 0-1)
  board[0][0] = { type: 'rook', color: 'black' };
  board[0][1] = { type: 'knight', color: 'black' };
  board[0][2] = { type: 'bishop', color: 'black' };
  board[0][3] = { type: 'queen', color: 'black' };
  board[0][4] = { type: 'king', color: 'black' };
  board[0][5] = { type: 'bishop', color: 'black' };
  board[0][6] = { type: 'knight', color: 'black' };
  board[0][7] = { type: 'rook', color: 'black' };
  for (let col = 0; col < 8; col++) {
    board[1][col] = { type: 'pawn', color: 'black' };
  }

  // Set up white pieces (bottom of board - rows 6-7)
  board[7][0] = { type: 'rook', color: 'white' };
  board[7][1] = { type: 'knight', color: 'white' };
  board[7][2] = { type: 'bishop', color: 'white' };
  board[7][3] = { type: 'queen', color: 'white' };
  board[7][4] = { type: 'king', color: 'white' };
  board[7][5] = { type: 'bishop', color: 'white' };
  board[7][6] = { type: 'knight', color: 'white' };
  board[7][7] = { type: 'rook', color: 'white' };
  for (let col = 0; col < 8; col++) {
    board[6][col] = { type: 'pawn', color: 'white' };
  }

  return board;
}

// Check if position is within board bounds
export function isValidPosition(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

// Get all possible moves for a piece (without considering check)
export function getPossibleMoves(board: Board, from: Position): Position[] {
  const piece = board[from.row][from.col];
  if (!piece) return [];

  const moves: Position[] = [];

  switch (piece.type) {
    case 'pawn':
      addPawnMoves(board, from, piece.color, moves);
      break;
    case 'rook':
      addLineMoves(board, from, piece.color, moves, [[0, 1], [0, -1], [1, 0], [-1, 0]]);
      break;
    case 'knight':
      addKnightMoves(board, from, piece.color, moves);
      break;
    case 'bishop':
      addLineMoves(board, from, piece.color, moves, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
      break;
    case 'queen':
      addLineMoves(board, from, piece.color, moves, [
        [0, 1], [0, -1], [1, 0], [-1, 0],
        [1, 1], [1, -1], [-1, 1], [-1, -1]
      ]);
      break;
    case 'king':
      addKingMoves(board, from, piece.color, moves);
      break;
  }

  return moves;
}

function addPawnMoves(board: Board, from: Position, color: PieceColor, moves: Position[]) {
  const direction = color === 'white' ? -1 : 1;
  const startRow = color === 'white' ? 6 : 1;

  // Forward move
  const oneForward = from.row + direction;
  if (isValidPosition(oneForward, from.col) && !board[oneForward][from.col]) {
    moves.push({ row: oneForward, col: from.col });

    // Initial two-square move
    if (from.row === startRow) {
      const twoForward = from.row + 2 * direction;
      if (!board[twoForward][from.col]) {
        moves.push({ row: twoForward, col: from.col });
      }
    }
  }

  // Diagonal captures
  for (const dc of [-1, 1]) {
    const newCol = from.col + dc;
    if (isValidPosition(oneForward, newCol)) {
      const target = board[oneForward][newCol];
      if (target && target.color !== color) {
        moves.push({ row: oneForward, col: newCol });
      }
    }
  }
}

function addLineMoves(
  board: Board,
  from: Position,
  color: PieceColor,
  moves: Position[],
  directions: number[][]
) {
  for (const [dr, dc] of directions) {
    let row = from.row + dr;
    let col = from.col + dc;

    while (isValidPosition(row, col)) {
      const target = board[row][col];
      if (!target) {
        moves.push({ row, col });
      } else {
        if (target.color !== color) {
          moves.push({ row, col });
        }
        break;
      }
      row += dr;
      col += dc;
    }
  }
}

function addKnightMoves(board: Board, from: Position, color: PieceColor, moves: Position[]) {
  const knightMoves = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];

  for (const [dr, dc] of knightMoves) {
    const row = from.row + dr;
    const col = from.col + dc;

    if (isValidPosition(row, col)) {
      const target = board[row][col];
      if (!target || target.color !== color) {
        moves.push({ row, col });
      }
    }
  }
}

function addKingMoves(board: Board, from: Position, color: PieceColor, moves: Position[]) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;

      const row = from.row + dr;
      const col = from.col + dc;

      if (isValidPosition(row, col)) {
        const target = board[row][col];
        if (!target || target.color !== color) {
          moves.push({ row, col });
        }
      }
    }
  }
}

// Find king position
export function findKing(board: Board, color: PieceColor): Position | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.type === 'king' && piece.color === color) {
        return { row, col };
      }
    }
  }
  return null;
}

// Check if a position is under attack by opponent
export function isUnderAttack(board: Board, position: Position, attackerColor: PieceColor): boolean {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === attackerColor) {
        const moves = getPossibleMoves(board, { row, col });
        if (moves.some(m => m.row === position.row && m.col === position.col)) {
          return true;
        }
      }
    }
  }
  return false;
}

// Check if a color's king is in check
export function isInCheck(board: Board, color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;

  const opponentColor = color === 'white' ? 'black' : 'white';
  return isUnderAttack(board, kingPos, opponentColor);
}

// Make a move and return new board state
export function makeMove(board: Board, from: Position, to: Position): Board {
  const newBoard = board.map(row => [...row]);
  newBoard[to.row][to.col] = newBoard[from.row][from.col];
  newBoard[from.row][from.col] = null;

  // Handle pawn promotion (auto-promote to queen for simplicity)
  const piece = newBoard[to.row][to.col];
  if (piece && piece.type === 'pawn') {
    if ((piece.color === 'white' && to.row === 0) || (piece.color === 'black' && to.row === 7)) {
      newBoard[to.row][to.col] = { type: 'queen', color: piece.color };
    }
  }

  return newBoard;
}

// Get legal moves (moves that don't leave own king in check) - STRICT version
export function getStrictLegalMoves(board: Board, from: Position): Position[] {
  const piece = board[from.row][from.col];
  if (!piece) return [];

  const possibleMoves = getPossibleMoves(board, from);
  
  return possibleMoves.filter(to => {
    const newBoard = makeMove(board, from, to);
    return !isInCheck(newBoard, piece.color);
  });
}

// Get legal moves - RELAXED version that allows human error
// Players can move any piece even if it doesn't save from check
// This makes the game more realistic with human mistakes possible
export function getLegalMoves(board: Board, from: Position): Position[] {
  const piece = board[from.row][from.col];
  if (!piece) return [];

  // Return all possible moves - no check restriction
  // Human error is now possible!
  return getPossibleMoves(board, from);
}

// Check if move is valid
export function isValidMove(board: Board, from: Position, to: Position, currentTurn: PieceColor): boolean {
  const piece = board[from.row][from.col];
  if (!piece || piece.color !== currentTurn) return false;

  const legalMoves = getLegalMoves(board, from);
  return legalMoves.some(m => m.row === to.row && m.col === to.col);
}

// Check for checkmate
export function isCheckmate(board: Board, color: PieceColor): boolean {
  if (!isInCheck(board, color)) return false;

  // Check if any piece can make a legal move
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color) {
        const legalMoves = getLegalMoves(board, { row, col });
        if (legalMoves.length > 0) return false;
      }
    }
  }

  return true;
}

// Check for stalemate
export function isStalemate(board: Board, color: PieceColor): boolean {
  if (isInCheck(board, color)) return false;

  // Check if any piece can make a legal move
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.color === color) {
        const legalMoves = getLegalMoves(board, { row, col });
        if (legalMoves.length > 0) return false;
      }
    }
  }

  return true;
}

// Check if a king has been captured (for relaxed mode)
export function isKingCaptured(board: Board, color: PieceColor): boolean {
  return findKing(board, color) === null;
}

// Get game status after a move
export function getGameStatus(board: Board, nextTurn: PieceColor): {
  status: 'active' | 'checkmate' | 'stalemate' | 'king_captured';
  winner?: PieceColor;
  inCheck: boolean;
} {
  // Check if king was captured (human error result)
  const opponentColor = nextTurn === 'white' ? 'black' : 'white';
  if (isKingCaptured(board, nextTurn)) {
    return {
      status: 'king_captured',
      winner: opponentColor,
      inCheck: false,
    };
  }

  const inCheck = isInCheck(board, nextTurn);

  // In relaxed mode, checkmate only happens if king is in check
  // AND the player has no pieces left to move at all
  // (Otherwise they can still make a mistake and get their king captured)
  if (isStalemate(board, nextTurn)) {
    if (inCheck) {
      // Traditional checkmate - no moves and in check
      return {
        status: 'checkmate',
        winner: opponentColor,
        inCheck: true,
      };
    }
    return {
      status: 'stalemate',
      inCheck: false,
    };
  }

  return {
    status: 'active',
    inCheck,
  };
}
