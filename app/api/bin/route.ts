import { NextRequest, NextResponse } from 'next/server';
import {
  moveToBin,
  listBinItems,
  permanentlyDelete,
  cleanupExpiredItems,
  getBinStats
} from '@/app/lib/bin';

// GET: List all items in bin
export async function GET() {
  try {
    // Clean up expired items first
    await cleanupExpiredItems();

    const items = await listBinItems();
    const stats = await getBinStats();

    return NextResponse.json({
      success: true,
      data: {
        items,
        stats,
      },
    });
  } catch (error) {
    console.error('Bin list error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to list bin items' },
      { status: 500 }
    );
  }
}

// POST: Move files to bin
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { files, projectPath } = body;

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json(
        { error: 'Files array is required' },
        { status: 400 }
      );
    }

    if (!projectPath || typeof projectPath !== 'string') {
      return NextResponse.json(
        { error: 'Project path is required' },
        { status: 400 }
      );
    }

    const result = await moveToBin(files, projectPath);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Move to bin error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to move files to bin' },
      { status: 500 }
    );
  }
}

// DELETE: Permanently delete files from bin
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'File IDs array is required' },
        { status: 400 }
      );
    }

    const result = await permanentlyDelete(ids);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Permanent delete error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete files' },
      { status: 500 }
    );
  }
}
