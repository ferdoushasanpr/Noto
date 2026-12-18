import { randomUUID } from 'node:crypto'
import type Database from 'better-sqlite3'
import { extractPlainTextFromJson } from '../services/noteSerializer'

export function seedIfEmpty(db: Database.Database): void {
  const alreadySeeded = db
    .prepare("SELECT value FROM settings WHERE key = 'db_seeded'")
    .get() as { value: string } | undefined

  if (alreadySeeded?.value === 'true') {
    return
  }

  const noteCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM notes').get() as { cnt: number }
  ).cnt

  if (noteCount > 0) {
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('db_seeded', 'true')").run()
    return
  }

  const now = new Date()
  const isoOffset = (minutesAgo: number) =>
    new Date(now.getTime() - minutesAgo * 60_000).toISOString()

  const tx = db.transaction(() => {
    // Seed notebooks matching specification
    const notebooks = [
      { id: randomUUID(), name: 'Apricot', color: '#E8925A', icon: 'sun', offset: 1400 },
      { id: randomUUID(), name: 'Banana', color: '#F5CF55', icon: 'sparkles', offset: 1200 },
      { id: randomUUID(), name: 'Cherry', color: '#E87582', icon: 'heart', offset: 1000 },
      { id: randomUUID(), name: 'Durian', color: '#76C5A2', icon: 'leaf', offset: 800 },
    ]

    const insertNotebook = db.prepare(`
      INSERT INTO notebooks (id, name, color, icon, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    for (const nb of notebooks) {
      const ts = isoOffset(nb.offset)
      insertNotebook.run(nb.id, nb.name, nb.color, nb.icon, ts, ts)
    }

    // Seed tags matching specification
    const tags = [
      { id: randomUUID(), name: 'name', color: '#7AA2F7', offset: 900 },
      { id: randomUUID(), name: 'StoryTelling Phrase', color: '#E8925A', offset: 880 },
      { id: randomUUID(), name: 'Take Action & Stake', color: '#76C5A2', offset: 860 },
      { id: randomUUID(), name: 'Leandro Paredes', color: '#A78BFA', offset: 840 },
      { id: randomUUID(), name: "Let's try more...", color: '#F5CF55', offset: 820 },
    ]

    const insertTag = db.prepare(`
      INSERT INTO tags (id, name, color, created_at)
      VALUES (?, ?, ?, ?)
    `)
    for (const tag of tags) {
      insertTag.run(tag.id, tag.name, tag.color, isoOffset(tag.offset))
    }

    const insertNote = db.prepare(`
      INSERT INTO notes (
        id, title, content_json, content_text, notebook_id,
        color, is_pinned, is_deleted, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL)
    `)
    const insertFts = db.prepare(`
      INSERT INTO notes_fts (note_id, title, content_text) VALUES (?, ?, ?)
    `)
    const insertNoteTag = db.prepare(`
      INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)
    `)

    const welcomeDoc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Your calm, fast, offline-first workspace for capturing ideas, organizing projects, and writing clearly. Everything is stored locally on your machine in SQLite—no account required.' },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Quick tips to get started' }],
        },
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Explore the three-panel layout and drag the borders to resize.' }] }],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Press ' },
                    { type: 'text', text: 'Ctrl + N', marks: [{ type: 'code' }] },
                    { type: 'text', text: ' to create a new note or ' },
                    { type: 'text', text: 'Ctrl + F', marks: [{ type: 'code' }] },
                    { type: 'text', text: ' to search instantly.' },
                  ],
                },
              ],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Type ' },
                    { type: 'text', text: '# ', marks: [{ type: 'code' }] },
                    { type: 'text', text: 'for headings, ' },
                    { type: 'text', text: '- ', marks: [{ type: 'code' }] },
                    { type: 'text', text: 'for lists, or ' },
                    { type: 'text', text: '[] ', marks: [{ type: 'code' }] },
                    { type: 'text', text: 'for interactive checklists.' },
                  ],
                },
              ],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Type ' },
                    { type: 'text', text: '#tag', marks: [{ type: 'code' }] },
                    { type: 'text', text: ' inside the editor to insert and link tags quickly.' },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: '“Good notes turn fleeting thoughts into lasting clarity.”', marks: [{ type: 'italic' }] },
              ],
            },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 3 },
          content: [{ type: 'text', text: 'Built for everyday focus' }],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Rich formatting: ', marks: [{ type: 'bold' }] },
                    { type: 'text', text: 'headings, highlights, colors, alignment, code blocks, images, and links.' },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Safe local storage: ', marks: [{ type: 'bold' }] },
                    { type: 'text', text: 'auto-save with status feedback, Trash recovery, and full export to Markdown, HTML, TXT, and PDF.' },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Switch themes anytime: ', marks: [{ type: 'bold' }] },
                    { type: 'text', text: 'open Settings to choose Light, Dark, or System Default.' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    }

    const storytellingDoc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'A curated list of opening lines and narrative beats for presentations and essays.' },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Strong hooks' }],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Start in the middle of the tension before explaining how you got there.' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Contrast what everyone assumes with the surprising detail you noticed.' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Name the stakes early: what happens if nothing changes?' }] }],
            },
          ],
        },
      ],
    }

    const sprintDoc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Weekly priorities and concrete next actions for the upcoming milestone.' },
          ],
        },
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Finalize user research interview notes' }] }],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Draft kickoff outline and share with stakeholders' }] }],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Review design polish checklist before release' }] }],
            },
          ],
        },
      ],
    }

    const readingDoc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Notes on tactical midfield positioning, tempo control, and vertical passing lanes inspired by Leandro Paredes.' },
          ],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Key takeaway: ', marks: [{ type: 'bold' }] },
            { type: 'text', text: 'scanning early buys an extra half-second to disguise line-breaking passes.', marks: [{ type: 'highlight', attrs: { color: '#F5CF55' } }] },
          ],
        },
      ],
    }

    const seedNotes = [
      {
        id: randomUUID(),
        title: 'Welcome to Noto',
        doc: welcomeDoc,
        notebookId: null,
        color: '#F5CF55',
        isPinned: 1,
        createdOffset: 100,
        updatedOffset: 5,
        tagIndices: [4],
      },
      {
        id: randomUUID(),
        title: 'Storytelling Phrasebook',
        doc: storytellingDoc,
        notebookId: notebooks[0].id, // Apricot
        color: '#E8925A',
        isPinned: 0,
        createdOffset: 300,
        updatedOffset: 65,
        tagIndices: [1],
      },
      {
        id: randomUUID(),
        title: 'Action Plan & Stakes',
        doc: sprintDoc,
        notebookId: notebooks[3].id, // Durian
        color: '#76C5A2',
        isPinned: 0,
        createdOffset: 420,
        updatedOffset: 140,
        tagIndices: [2],
      },
      {
        id: randomUUID(),
        title: 'Midfield Study Notes',
        doc: readingDoc,
        notebookId: notebooks[1].id, // Banana
        color: '#7AA2F7',
        isPinned: 0,
        createdOffset: 600,
        updatedOffset: 240,
        tagIndices: [0, 3],
      },
    ]

    for (const n of seedNotes) {
      const json = JSON.stringify(n.doc)
      const text = extractPlainTextFromJson(json)
      insertNote.run(
        n.id,
        n.title,
        json,
        text,
        n.notebookId,
        n.color,
        n.isPinned,
        isoOffset(n.createdOffset),
        isoOffset(n.updatedOffset)
      )
      insertFts.run(n.id, n.title, text)
      for (const idx of n.tagIndices) {
        insertNoteTag.run(n.id, tags[idx].id)
      }
    }

    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('db_seeded', 'true')").run()
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('lastOpenedNoteId', ?)").run(
      JSON.stringify(seedNotes[0].id)
    )
  })

  tx()
}
