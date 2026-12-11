type RetryOptions = {
  maxAttempts: number;
  shouldRetry: (error: unknown) => boolean;
};

export async function withRetry<T>(
  operation: () => Promise<T>,
  { maxAttempts, shouldRetry }: RetryOptions
): Promise<T> {
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError("maxAttempts must be a positive integer");
  }

  for (let attempt = 1; attempt < maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!shouldRetry(error)) throw error;
    }
  }

  return operation();
}
