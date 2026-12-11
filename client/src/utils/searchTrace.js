export function binarySearch(nums, target, onStep) {
  let low = 0;
  let high = nums.length - 1;
  onStep?.({ phase: 'ready', low, high, mid: null });

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    const value = nums[mid];
    onStep?.({ phase: 'compare', low, high, mid, value });
    if (value === target) {
      onStep?.({ phase: 'found', low, high, mid, value });
      return mid;
    }
    if (value < target) {
      low = mid + 1;
      onStep?.({ phase: 'raise-low', low, high, mid, value });
    } else {
      high = mid - 1;
      onStep?.({ phase: 'lower-high', low, high, mid, value });
    }
  }

  onStep?.({ phase: 'missing', low, high, mid: null });
  return -1;
}

export function parseSearchInput(numbers, target, maxLength) {
  const values = numbers.split(',').map((part) => part.trim());
  const validInteger = (value) => /^[+-]?\d+$/.test(value) && Math.abs(Number(value)) <= 1_000_000_000;
  if (values.length > maxLength || !values.every(validInteger)) return { error: `Enter 1–${maxLength} comma-separated integers between −10⁹ and 10⁹.` };
  if (!validInteger(target.trim())) return { error: 'Enter an integer target between −10⁹ and 10⁹.' };
  const nums = values.map(Number);
  if (nums.some((value, index) => index > 0 && value <= nums[index - 1])) return { error: 'Binary search needs distinct integers in ascending order.' };
  return { input: { nums, target: Number(target) } };
}
