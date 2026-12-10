import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { diagnoseWithRag } from '@/lib/knowledge-base';
import { checkRateLimit } from '@/lib/rate-limit';

const DiagnoseSchema = z.object({
  query: z.string().trim().min(4, 'Please describe the issue in at least 4 characters.'),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    const rl = checkRateLimit(`diagnose:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Try again in a minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = DiagnoseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid request.' },
        { status: 400 }
      );
    }
    const { query } = parsed.data;

    const baseDiagnosis = diagnoseWithRag(query);
    const apiKey = process.env.OPENAI_API_KEY;

    if (apiKey) {
      try {
        const context = baseDiagnosis.citations
          .map((c) => `[${c.brand} ${c.model} - ${c.section}]: ${c.snippet}`)
          .join('\n');

        const llmRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            temperature: 0.2,
            messages: [
              {
                role: 'system',
                content:
                  'You are LocalFix AI. Summarize the likely root cause in 2 concise sentences grounded ONLY in the provided manual excerpts.',
              },
              {
                role: 'user',
                content: `Issue: ${query}\n\nManual Excerpts:\n${context}`,
              },
            ],
          }),
        });

        if (llmRes.ok) {
          const llmData = await llmRes.json();
          const refinedSummary = llmData?.choices?.[0]?.message?.content?.trim();
          if (refinedSummary) {
            baseDiagnosis.summary = refinedSummary;
          }
        }
      } catch {
        // Fallback silently to local RAG summary
      }
    }

    return NextResponse.json({
      diagnosis: baseDiagnosis,
      pipeline: {
        retriever: apiKey ? 'rag-bm25 + gpt-4o-mini' : 'local-rag-bm25-v1',
        chunksSearched: 7,
        timestamp: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to process diagnosis request.' },
      { status: 500 }
    );
  }
}
