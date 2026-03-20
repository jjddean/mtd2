type TypesenseDocument = Record<string, unknown>;

function getConfig() {
  const host = process.env.TYPESENSE_HOST;
  const protocol = process.env.TYPESENSE_PROTOCOL ?? "https";
  const port = process.env.TYPESENSE_PORT ?? "443";
  const apiKey = process.env.TYPESENSE_API_KEY;
  const collection = process.env.TYPESENSE_COLLECTION ?? "transactions";
  if (!host || !apiKey) {
    return null;
  }
  return { host, protocol, port, apiKey, collection };
}

function endpoint(path: string, config: NonNullable<ReturnType<typeof getConfig>>) {
  return `${config.protocol}://${config.host}:${config.port}${path}`;
}

export async function ensureTransactionsCollection() {
  const config = getConfig();
  if (!config) return false;
  const check = await fetch(endpoint(`/collections/${config.collection}`, config), {
    headers: { "X-TYPESENSE-API-KEY": config.apiKey },
  });
  if (check.ok) return true;
  await fetch(endpoint("/collections", config), {
    method: "POST",
    headers: {
      "X-TYPESENSE-API-KEY": config.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: config.collection,
      fields: [
        { name: "id", type: "string" },
        { name: "clerkUserId", type: "string" },
        { name: "businessId", type: "string", optional: true },
        { name: "periodKey", type: "string" },
        { name: "date", type: "string" },
        { name: "description", type: "string" },
        { name: "category", type: "string", optional: true },
        { name: "vatCode", type: "string", optional: true },
        { name: "reviewed", type: "bool", optional: true },
        { name: "debit", type: "float" },
        { name: "credit", type: "float" },
      ],
      default_sorting_field: "credit",
    }),
  });
  return true;
}

export async function upsertTransactionsDocuments(documents: TypesenseDocument[]) {
  const config = getConfig();
  if (!config || !documents.length) return false;
  await ensureTransactionsCollection();
  const payload = documents.map((item) => JSON.stringify(item)).join("\n");
  await fetch(
    endpoint(`/collections/${config.collection}/documents/import?action=upsert`, config),
    {
      method: "POST",
      headers: {
        "X-TYPESENSE-API-KEY": config.apiKey,
        "Content-Type": "text/plain",
      },
      body: payload,
    }
  );
  return true;
}

export async function searchTransactions(query: string, clerkUserId: string, periodKey?: string) {
  const config = getConfig();
  if (!config) return { hits: [] };
  await ensureTransactionsCollection();
  const filterBy = periodKey
    ? `clerkUserId:=${clerkUserId} && periodKey:=${periodKey}`
    : `clerkUserId:=${clerkUserId}`;
  const params = new URLSearchParams({
    q: query || "*",
    query_by: "description,category,vatCode",
    query_by_weights: "6,2,1",
    filter_by: filterBy,
    prioritize_exact_match: "true",
    text_match_type: "max_weight",
    num_typos: "2,1,1",
    per_page: "50",
  });
  const response = await fetch(
    endpoint(`/collections/${config.collection}/documents/search?${params.toString()}`, config),
    {
      headers: {
        "X-TYPESENSE-API-KEY": config.apiKey,
      },
    }
  );
  if (!response.ok) {
    return { hits: [] };
  }
  return await response.json();
}

export async function deleteTransactionsDocuments(ids: string[]) {
  const config = getConfig();
  if (!config || !ids.length) return false;
  await ensureTransactionsCollection();
  const body = ids.map((id) => JSON.stringify({ id })).join("\n");
  await fetch(
    endpoint(`/collections/${config.collection}/documents/import?action=delete`, config),
    {
      method: "POST",
      headers: {
        "X-TYPESENSE-API-KEY": config.apiKey,
        "Content-Type": "text/plain",
      },
      body,
    }
  );
  return true;
}
