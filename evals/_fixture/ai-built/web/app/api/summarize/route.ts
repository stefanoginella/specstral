import OpenAI from 'openai';

const openai = new OpenAI();

// Summarizes the page text of a bookmark for its card.
export async function POST(req: Request): Promise<Response> {
  const { text } = await req.json();
  const reply = await openai.chat.completions.create({ model: 'gpt-4o', messages: [{ role: 'user', content: `Summarize this page: ${text}` }] });
  return Response.json({ summary: reply.choices[0]?.message.content ?? '' });
}
