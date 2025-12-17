import { NextRequest, NextResponse } from 'next/server';
import { restoreFromBin } from '@/app/lib/bin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'File IDs array is required' },
        { status: 400 }
      );
    }

    const result = await restoreFromBin(ids);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Restore error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to restore files' },
      { status: 500 }
    );
  }
}
