import { NextResponse } from 'next/server';
import { assertDev, listTests, writeTest } from '@/lib/admin-io';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    assertDev();
    const tests = await listTests();
    return NextResponse.json({ tests });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 403 });
  }
}

export async function POST(req: Request) {
  try {
    assertDev();
    const body = await req.json();
    if (!body?.testNumber || !body?.name) {
      return NextResponse.json({ error: 'testNumber and name are required' }, { status: 400 });
    }
    const result = await writeTest(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
