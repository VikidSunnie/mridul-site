import { NextResponse } from 'next/server';
import { clients } from '@/lib/data';

export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_LIVE_AI !== '1' || !process.env.GEMINI_API_KEY) return NextResponse.json({ error: 'AI is not switched on.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 500) : '';
  if (!question || !clients.some((c) => c.name === body.client)) return NextResponse.json({ error: 'Send a client and a question.' }, { status: 400 });
  const { askAgent } = await import('@/ai/agent');
  return NextResponse.json(await askAgent(body.client, question));
}
