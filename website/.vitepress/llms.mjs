import { readdirSync, readFileSync } from 'node:fs';
import { plainText } from './locale-head.mjs';

// llms.txt (llmstxt.org) for answer engines, made from the English FAQ and guide at the end of the
// build: the summary is the FAQ's first answer, every FAQ answer follows in plain text, and the
// guide's pages are listed with their own descriptions. Nothing in it is written twice.

const frontMatter = (markdown, key) => markdown.match(new RegExp(`^${key}: "?(.*?)"?$`, 'm'))?.[1];
const cells = row =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => plainText(cell));

// A section's Markdown as plain lines: list items and paragraphs as they read, a table's rows as
// "column: value" pairs so a row still says what each value is (a dash between them, since a
// value can hold its own semicolon).
function plainLines(markdown) {
  const lines = [];
  for (const block of markdown.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text || /^(<|:::|!\[)/.test(text)) continue;
    if (text.startsWith('|')) {
      const [header, , ...rows] = text.split('\n').map(cells);
      for (const row of rows) lines.push(`- ${row.map((value, i) => `${header[i]}: ${value}`).join(' — ')}`);
    } else if (/^[-*]\s/.test(text)) {
      for (const item of text.split(/\n(?=[-*]\s)/)) lines.push(`- ${plainText(item)}`);
    } else lines.push(...(lines.length ? [''] : []), plainText(text));
  }
  return lines;
}

export function llmsText(root, site, alternateNames) {
  const read = path => readFileSync(new URL(path, root), 'utf8');
  const page = name => `${site}guide/${name}`.replace(/\/index$/, '/');
  const answers = read('guide/faq.md')
    .split(/^## /m)
    .slice(1)
    .map(section => {
      const [heading, ...body] = section.split('\n');
      return { question: heading.replace(/\s*\{#.*\}$/, '').trim(), lines: plainLines(body.join('\n')) };
    });
  const summary = answers[0].lines[0].replace(/^- /, '');
  const guide = read('guide/index.md');
  const listed = [...guide.matchAll(/^\| \[([^\]]+)\]\(\.\/([\w-]+)\.md\) \| (.+?) \|$/gm)].map(
    ([, title, name, what]) => ({
      title,
      name,
      description: frontMatter(read(`guide/${name}.md`), 'description') ?? plainText(what),
    }),
  );
  const tools = readdirSync(new URL('guide/', root))
    .map(file => file.replace(/\.md$/, ''))
    .filter(name => name !== 'index' && !listed.some(entry => entry.name === name))
    .sort()
    .map(name => {
      const markdown = read(`guide/${name}.md`);
      return { title: frontMatter(markdown, 'title'), name, description: frontMatter(markdown, 'description') };
    });
  const entry = ({ title, name, description }) => `- [${title}](${page(name)}): ${description}`;
  // The page for people who already have a pet from the ChatGPT app or Codex, outside the guide.
  const pets = read('chatgpt-pets.md');
  const [korean, japanese] = alternateNames;
  return [
    '# PlayPets',
    '',
    `> ${summary}`,
    '',
    `Also written ${korean} (Korean) and ${japanese} (Japanese). The site is in English (${site}), Korean (${site}ko/), Japanese (${site}ja/) and Simplified Chinese (${site}zh-hans/).`,
    '',
    `## Answers`,
    '',
    `From the FAQ (${page('faq')}).`,
    ...answers.flatMap(({ question, lines }) => ['', `### ${question}`, '', ...lines]),
    '',
    '## Guide',
    '',
    `- [Guide](${page('index')}): ${plainText(
      guide
        .replace(/^#.*$/m, '')
        .trim()
        .split(/\n\s*\n/)[0],
    )}`,
    ...listed.map(entry),
    '',
    '## ChatGPT and Codex pets',
    '',
    `- [${frontMatter(pets, 'title')}](${site}chatgpt-pets): ${frontMatter(pets, 'description')}`,
    '',
    '## Creation tools',
    '',
    ...tools.map(entry),
    '',
    '## Optional',
    '',
    `- [Release notes](${site}releases/)`,
    '- [Source code](https://github.com/gaerae/playpets)',
    `- [Developer docs](${site}dev/)`,
    '',
  ].join('\n');
}
