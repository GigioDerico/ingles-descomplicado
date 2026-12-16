import type { FaqItem } from '@/config/launch';

export interface FaqAccordionProps {
  items: readonly FaqItem[];
  showPrice?: boolean;
}

/**
 * Renders configured FAQ items as accessible <details>/<summary> disclosures,
 * omitting unconfirmed (null) entries and switching copy when price is hidden.
 */
export function FaqAccordion({ items, showPrice = true }: FaqAccordionProps) {
  const resolvedItems = items
    .map((item) => {
      const text =
        showPrice === false && item.priceHiddenAnswer
          ? item.priceHiddenAnswer
          : item.answer;
      return {
        question: item.question,
        answer: text,
      };
    })
    .filter(
      (item): item is { question: string; answer: string } =>
        typeof item.answer === 'string' && item.answer.trim().length > 0
    );

  if (resolvedItems.length === 0) {
    return null;
  }

  return (
    <div>
      {resolvedItems.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <div>{item.answer}</div>
        </details>
      ))}
    </div>
  );
}
