/* This test audits the rendered HTML of every lesson (KaTeX output, code
   blocks, tables), so it inspects the DOM directly by design. */
/* eslint-disable testing-library/no-container, testing-library/no-node-access */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MarkdownContent from '../../components/MarkdownContent';

vi.mock('../../context/VisualSettingsContext', () => ({
  useVisualSettings: () => ({ fezcodexTheme: 'brutalist', blogPostViewMode: 'standard' }),
}));
// Mermaid needs real browser layout; diagrams are checked in headless Chrome.
vi.mock('../../components/MermaidDiagram', () => ({
  default: ({ chart }) => <pre data-mermaid="1">{chart}</pre>,
}));

const DIR = path.join(process.cwd(), 'public/posts/how-llms-work');
const lessons = fs.readdirSync(DIR).filter((f) => f.endsWith('.txt')).sort();

afterEach(cleanup);

it.each(lessons)('%s renders: math, labs, code, tables', async (name) => {
  const errors = vi.spyOn(console, 'error');
  const md = fs.readFileSync(path.join(DIR, name), 'utf8');
  const { container } = render(
    <MemoryRouter>
      <MarkdownContent content={md} />
    </MemoryRouter>,
  );
  const labs = (md.match(/<llm-experiment /g) || []).length;
  const regions = labs ? await screen.findAllByRole('region', { name: /experiment$/ }) : [];
  expect(regions).toHaveLength(labs);

  const prose = md.replace(/```[\s\S]*?```/g, ''); // dollar signs inside code blocks are just text
  const needsMath = /\$[^$\n]+\$/.test(prose);
  expect(Boolean(container.querySelector('.katex')) || !needsMath).toBe(true);
  expect(container.querySelector('.katex-error')).toBeNull();

  const blocks = (md.match(/^```\w+ file=/gm) || []).length;
  expect(container.querySelectorAll('pre').length).toBeGreaterThanOrEqual(blocks);

  const needsTable = /^\|.*\|\s*$/m.test(md);
  expect(Boolean(container.querySelector('table')) || !needsTable).toBe(true);

  // Every "file=" block must have been filled by npm run sync-course-code.
  expect(container.textContent).not.toMatch(/\(synced from the course (project|code)\)/);
  const real = errors.mock.calls.filter((c) => !String(c[0]).includes('act('));
  expect(real).toEqual([]);
});
