export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
  maxRetries = 6,
): Promise<T> {
  let attempt = 0;
  let backoff = 500;
  while (true) {
    const res = await fetch(url, init);
    if (res.ok) return (await res.json()) as T;
    if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
      const retryAfter = Number(res.headers.get("retry-after"));
      const wait =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : backoff;
      await sleep(wait);
      backoff = Math.min(backoff * 2, 30_000);
      attempt += 1;
      continue;
    }
    throw new Error(`${url} → ${res.status} ${res.statusText}`);
  }
}

export async function fetchText(
  url: string,
  init?: RequestInit,
  maxRetries = 6,
): Promise<string> {
  let attempt = 0;
  let backoff = 500;
  while (true) {
    const res = await fetch(url, init);
    if (res.ok) return await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
      await sleep(backoff);
      backoff = Math.min(backoff * 2, 30_000);
      attempt += 1;
      continue;
    }
    throw new Error(`${url} → ${res.status} ${res.statusText}`);
  }
}

export async function mapConcurrent<I, O>(
  inputs: readonly I[],
  worker: (i: I, idx: number) => Promise<O>,
  concurrency: number,
): Promise<O[]> {
  const out: O[] = new Array(inputs.length);
  let cursor = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const i = cursor++;
      if (i >= inputs.length) return;
      out[i] = await worker(inputs[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}
