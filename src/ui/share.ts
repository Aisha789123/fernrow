import type { DailyResult } from '../core/daily';
import { formatDayMonthYear } from '../core/dates';
import { formatNumber, type Language, streakText, translate } from '../i18n';

export function formatShareText(
  result: DailyResult,
  streakDays: number,
  language: Language,
): string {
  return [
    translate(language, 'shareHeader', { date: formatDayMonthYear(result.date) }),
    `🌱 ${translate(language, 'pointsAndLines', {
      score: formatNumber(result.score, language),
      lines: result.lines,
    })}`,
    `🔥 ${streakText(streakDays, language)}`,
  ].join('\n');
}

export type ShareOutcome = 'shared' | 'copied' | 'failed';

export async function shareText(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'failed';
      }
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
