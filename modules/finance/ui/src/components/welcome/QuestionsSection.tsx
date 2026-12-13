/*
 * QuestionsSection: the FAQ on the welcome page. A two-tone heading on the
 * left, hairline rows on the right; each row opens with a turning plus.
 *
 * Jarvis CFO: laid out after ThreeUI's "Forma AI" FAQ section (MIT, Meng To),
 * with our own copy, Radix Accordion for keyboard and screen-reader support,
 * and index.css tokens for colour and type.
 */
import * as Accordion from '@radix-ui/react-accordion';
import { Plus } from 'lucide-react';
import '@/styles/motion.css';

export interface QuestionItem {
  q: string;
  a: string;
}

const DEFAULT_QUESTIONS: QuestionItem[] = [
  {
    q: 'Does my data leave this computer?',
    a: 'Not unless you choose a cloud model. Prices, filings and news are fetched to your machine, your notes and reports stay in local storage, and the default models run on your own hardware. When you pick Claude, ChatGPT or another cloud model for a task, only that task is sent, and the model picker says so.',
  },
  {
    q: 'Which models can I use?',
    a: 'Any model you configure in Settings: local ones through Ollama, cloud ones with your own API key, or Claude and ChatGPT through the plans you already pay for. You choose per task, so a quick lookup can use a small local model while a long report uses a stronger one.',
  },
  {
    q: 'Where do the numbers come from?',
    a: 'Prices and fundamentals from Financial Modeling Prep and Yahoo Finance, macro series from FRED, annual reports linked to SEC EDGAR, and news from the feeds the backend collects. Figures in a report come from tool calls against those sources: the model writes the words, not the numbers.',
  },
  {
    q: 'What does "keeps itself up to date" mean?',
    a: 'A report remembers the goal behind it. When you come back after a while, the agent fetches fresh data and updates the modules on the page, and you can hand a page to a scheduled job that checks it for you.',
  },
  {
    q: 'Can it trade or move money?',
    a: 'No. AlphaStream reads and analyses. It has no trading, payment or transfer tools, and any change to your workspace is shown as a preview you keep or undo.',
  },
  {
    q: 'Do I need to know how to code?',
    a: 'No. Ask in plain language. The notebook and the open-source code are there if you want to go further, but nothing requires them.',
  },
];

export interface QuestionsSectionProps {
  eyebrow?: string;
  lead?: string;
  follow?: string;
  intro?: string;
  items?: QuestionItem[];
}

export function QuestionsSection({
  eyebrow = 'Before you start',
  lead = 'Asked often.',
  follow = 'Answered plainly.',
  intro = 'What people want to know before they let an agent near their research.',
  items = DEFAULT_QUESTIONS,
}: QuestionsSectionProps) {
  return (
    <section aria-labelledby="questions-heading" className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <span className="as-eyebrow">{eyebrow}</span>
        <h2
          id="questions-heading"
          className="mt-6 text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[52px]"
        >
          <span className="block text-foreground">{lead}</span>
          <span className="block text-muted-foreground">{follow}</span>
        </h2>
        <p className="mt-6 max-w-[34ch] text-[15px] leading-relaxed text-muted-foreground">{intro}</p>
      </div>

      <Accordion.Root type="single" collapsible className="border-t border-border">
        {items.map((item, i) => (
          <Accordion.Item key={item.q} value={`q-${i}`} className="group border-b border-border">
            <Accordion.Header>
              <Accordion.Trigger className="flex w-full items-center justify-between gap-6 py-6 text-left text-[16px] text-foreground/90 outline-none transition-colors hover:text-foreground focus-visible:text-foreground">
                <span>{item.q}</span>
                <Plus
                  aria-hidden="true"
                  strokeWidth={1.4}
                  className="h-4 w-4 flex-none text-muted-foreground transition-transform duration-300 ease-out group-data-[state=open]:rotate-45 group-data-[state=open]:text-ember"
                />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
              <p className="max-w-[62ch] pb-6 pr-10 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  );
}

export default QuestionsSection;
