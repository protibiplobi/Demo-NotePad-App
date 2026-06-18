import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { content } = await request.json()

    if (!content?.trim()) {
      return NextResponse.json({ error: 'No content provided' }, { status: 400 })
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Polish the following note grammatically. Fix grammar, punctuation, spelling, and sentence structure. Keep the original meaning, tone, and formatting intact. Return only the polished text with no explanations or commentary.\n\n${content}`
            }]
          }]
        }),
      }
    )

    const data = await response.json()
    const polished = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    return NextResponse.json({ polished })

  } catch (err) {
    console.error('Polish error:', err)
    return NextResponse.json({ error: 'Failed to polish note' }, { status: 500 })
  }
}