import { NextResponse } from 'next/server';
import { assertDev, deleteTest, readTest, writeTest } from '@/lib/admin-io';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    const test = await readTest(params.id);
    if (!test) {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }
    return NextResponse.json({ test });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 403 },
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    const body = await req.json();
    const test = await writeTest({ ...body, id: params.id });
    return NextResponse.json({ test });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    await deleteTest(params.id);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 400 },
    );
  }
}
