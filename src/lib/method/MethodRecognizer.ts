import type { MethodDetectionResult } from '@/types/method';
import type { RecognizerInput } from './types';
import { cfopRecognize } from './cfopRecognizer';
import { rouxRecognize } from './rouxRecognizer';
import { zzRecognize } from './zzRecognizer';
import { lblRecognize } from './lblRecognizer';
import { detectHybrid } from './hybridDetector';

export function recognizeMethod(input: RecognizerInput): MethodDetectionResult {
  const results = [
    cfopRecognize(input),
    rouxRecognize(input),
    zzRecognize(input),
    lblRecognize(input),
  ];
  return detectHybrid(results);
}
