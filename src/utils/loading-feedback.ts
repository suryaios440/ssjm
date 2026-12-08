const MIN_VISIBLE_LOADING_MS = 350;

export async function keepLoadingVisible(startedAt: number) {
  const remaining = MIN_VISIBLE_LOADING_MS - (Date.now() - startedAt);
  if (remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, remaining));
}
