type TransactionForAi = {
  id: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
};

type ClassifiedTransaction = {
  id: string;
  category: string;
  vatCode: string;
  confidence: number;
  reasoning: string;
  mixedSupply: boolean;
  allowable: boolean;
};

export async function classifyBatch(rows: TransactionForAi[]): Promise<ClassifiedTransaction[]> {
  if (!rows.length) return [];
  const model = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return rows.map((row) => ({
      id: row.id,
      category: row.credit > 0 ? "Sales" : "Other expenses",
      vatCode: "Outside scope",
      confidence: 0.5,
      reasoning: "No Groq key configured.",
      mixedSupply: false,
      allowable: true,
    }));
  }
  const prompt = `Classify UK MTD ITSA self-employment transactions. Return JSON array only with keys: id, category, vatCode, confidence, reasoning, mixedSupply, allowable. Input: ${JSON.stringify(rows)}`;
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
    }),
  });
  if (!response.ok) {
    throw new Error(`Groq classify failed: ${response.status}`);
  }
  const result = await response.json();
  const content = result.choices?.[0]?.message?.content ?? "[]";
  const parsed = JSON.parse(content);
  return Array.isArray(parsed) ? parsed : [];
}

export async function classifyTransactions(rows: TransactionForAi[]) {
  const all: ClassifiedTransaction[] = [];
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const out = await classifyBatch(chunk);
    all.push(...out);
  }
  return all;
}

export function aggregateForPeriod(rows: Array<TransactionForAi & Partial<ClassifiedTransaction>>) {
  const aggregate: Record<string, { income: number; expense: number }> = {};
  for (const row of rows) {
    const key = row.category ?? "Uncategorised";
    if (!aggregate[key]) {
      aggregate[key] = { income: 0, expense: 0 };
    }
    aggregate[key].income += row.credit ?? 0;
    aggregate[key].expense += row.debit ?? 0;
  }
  return aggregate;
}
