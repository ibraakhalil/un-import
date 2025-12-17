import { NextRequest, NextResponse } from 'next/server';
import { scanProject, validateProjectPath } from '@/app/lib/scanner';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectPath } = body;

    if (!projectPath || typeof projectPath !== 'string') {
      return NextResponse.json(
        { error: 'Project path is required' },
        { status: 400 }
      );
    }

    // Validate the project path
    const validation = await validateProjectPath(projectPath);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // Scan the project
    const result = await scanProject(projectPath);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Scan error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to scan project' },
      { status: 500 }
    );
  }
}
