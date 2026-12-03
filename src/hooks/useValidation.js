import { useMemo } from 'react';
import { validateRoster } from '../utils/validator';

export function useValidation(input) {
  return useMemo(() => validateRoster(input), [input]);
}
