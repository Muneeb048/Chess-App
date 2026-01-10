import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import GameRequest from '@/models/GameRequest';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';
import { publishEvent } from '@/lib/redis';

// GET all pending game requests
export async function GET() {
  try {
    await connectToDatabase();

    const requests = await GameRequest.find({ status: 'pending' })
      .sort({ createdAt: -1 })
      .limit(50);

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('Get requests error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create a new game request
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const authHeader = request.headers.get('authorization');
    const token = getTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Check if user already has a pending request
    const existingRequest = await GameRequest.findOne({
      playerId: payload.userId,
      status: 'pending',
    });

    if (existingRequest) {
      return NextResponse.json(
        { error: 'You already have a pending request', request: existingRequest },
        { status: 400 }
      );
    }

    // Create new game request
    const gameRequest = await GameRequest.create({
      playerId: payload.userId,
      playerName: payload.username,
      status: 'pending',
    });

    // Notify all clients about the new request
    try {
      await publishEvent('lobby:updates', { 
        type: 'request_created', 
        requestId: gameRequest._id.toString() 
      });
    } catch (redisError) {
      console.error('Redis publish error:', redisError);
      // Continue even if Redis fails
    }

    return NextResponse.json({
      message: 'Game request created',
      request: gameRequest,
    });
  } catch (error) {
    console.error('Create request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE cancel a game request
export async function DELETE(request: NextRequest) {
  try {
    await connectToDatabase();

    const authHeader = request.headers.get('authorization');
    const token = getTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Find and update user's pending request
    const result = await GameRequest.findOneAndUpdate(
      { playerId: payload.userId, status: 'pending' },
      { status: 'cancelled' }
    );

    if (!result) {
      return NextResponse.json(
        { error: 'No pending request found' },
        { status: 404 }
      );
    }

    // Immediately notify all clients about the cancellation
    try {
      await publishEvent('lobby:updates', { 
        type: 'request_cancelled', 
        requestId: result._id.toString() 
      });
    } catch (redisError) {
      console.error('Redis publish error:', redisError);
      // Continue even if Redis fails
    }

    return NextResponse.json({ message: 'Request cancelled' });
  } catch (error) {
    console.error('Cancel request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
