const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = 'claude-sonnet-4-6';

async function mapColumns(headers, sample) {
  const sampleText = sample.slice(0, 3).map(row => row.join(' | ')).join('\n');
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 400,
    system: 'You are a CRM data mapper. Respond ONLY with a valid JSON object, no explanation.',
    messages: [{
      role: 'user',
      content: `Map each CSV header to the best CRM field name.
CSV headers: ${headers.join(', ')}
Sample data:
${sampleText}

Available CRM fields: first_name, last_name, email, phone, title, company_name, deal_title, deal_value, tags
Use SKIP for headers that don't match any field.
Respond with JSON like: {"Header Name": "crm_field"}`
    }]
  });

  try {
    const text = message.content[0].text.trim();
    const jsonStr = text.startsWith('{') ? text : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
    return JSON.parse(jsonStr);
  } catch {
    return {};
  }
}

async function summarizeNotes(notes) {
  const notesText = notes.map(n => `[${n.created_at}] ${n.body}`).join('\n\n');
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 300,
    system: 'You are a CRM assistant. Summarize CRM notes concisely.',
    messages: [{
      role: 'user',
      content: `Summarize these CRM notes into 3-5 bullet points covering key facts, concerns raised, and next steps:\n\n${notesText}`
    }]
  });
  return message.content[0].text;
}

async function streamEmailDraft(res, contact, deal, recentNotes, tone, goal) {
  const context = `Contact: ${contact.first_name} ${contact.last_name || ''}, ${contact.title || 'unknown title'} at ${contact.company_name || 'unknown company'} (${contact.email || 'no email'})
Deal: "${deal.title}" — Stage: ${deal.stage}, Value: ${deal.value ? `$${deal.value}` : 'not set'}
Recent notes:
${recentNotes.map(n => n.body).join('\n')}
Goal: ${goal || 'follow up'}
Tone: ${tone || 'professional'}`;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 700,
    system: 'You are a sales assistant. Write a concise, personalized sales email. Return JSON with keys "subject" and "body". No markdown, just the JSON object.',
    messages: [{ role: 'user', content: context }]
  });

  for await (const chunk of stream) {
    if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
      res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`);
    }
  }
  res.write('data: [DONE]\n\n');
  res.end();
}

module.exports = { mapColumns, summarizeNotes, streamEmailDraft };
