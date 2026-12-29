import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Upload, Plus, Trash2, Search, FileText, Layers, MessageSquareText } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useStore } from '@/store/useStore';
import { chunkText, retrieveFromNotes } from '@/lib/aiEngine';
import { uploadNoteFileToBackend } from '@/lib/api';

export default function NotesRAG() {
  const location = useLocation();
  const navigate = useNavigate();
  const { notes, subjects, addNote, deleteNote, aiSettings, authToken } = useStore();

  const initialSubj = (location.state as { subjectId?: string } | null)?.subjectId ?? 'all';
  const [filterSubj, setFilterSubj] = useState(initialSubj);
  const [selectedNoteId, setSelectedNoteId] = useState<string>(notes[0]?.id ?? '');
  const [openAdd, setOpenAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [tags, setTags] = useState('');
  const [content, setContent] = useState('');
  const [fileName, setFileName] = useState<string | undefined>(undefined);

  const [query, setQuery] = useState('How does BCNF differ from 3NF?');

  const visibleNotes = useMemo(
    () => (filterSubj === 'all' ? notes : notes.filter((n) => n.subjectId === filterSubj)),
    [notes, filterSubj]
  );

  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? visibleNotes[0];
  const chunks = useMemo(
    () => (selectedNote ? chunkText(selectedNote.content, aiSettings.chunkSize, 80) : []),
    [selectedNote, aiSettings.chunkSize]
  );

  const retrievalResults = useMemo(
    () =>
      query.trim().length > 2
        ? retrieveFromNotes(query, notes, {
            topK: aiSettings.ragTopK,
            chunkSize: aiSettings.chunkSize,
            subjectId: filterSubj === 'all' ? undefined : filterSubj,
          })
        : [],
    [query, notes, aiSettings.ragTopK, aiSettings.chunkSize, filterSubj]
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const isPdf = file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      if (!authToken) {
        toast.error('PDF parsing requires a connected FastAPI server account. Start the backend or upload .md / .txt files.');
        return;
      }
      try {
        const uploaded = await uploadNoteFileToBackend({
          file,
          subjectId: subjectId || subjects[0]?.id,
          backendUrl: aiSettings.backendUrl,
          token: authToken,
        });
        addNote(
          {
            id: uploaded.id,
            title: uploaded.title,
            subjectId: subjectId || subjects[0]?.id || '',
            content: uploaded.content,
            sourceType: 'uploaded',
            fileName: uploaded.fileName,
            createdAt: new Date().toISOString().split('T')[0],
            tags: ['PDF'],
          },
          { skipSync: true }
        );
        setSelectedNoteId(uploaded.id);
        toast.success(`Indexed PDF "${uploaded.title}" (${uploaded.chunkCount} chunks).`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'PDF upload failed.');
      }
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please upload text/markdown files under 2 MB in browser mode.');
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    if (!title) setTitle(file.name.replace(/\.(txt|md|markdown|csv)$/i, ''));
    setContent(text);
    setOpenAdd(true);
    toast.success(`Loaded ${file.name} — review and click Index Note.`);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error('Title and note content are required.');
      return;
    }
    const id = `note-${Date.now()}`;
    addNote({
      id,
      title: title.trim(),
      subjectId: subjectId || subjects[0]?.id || '',
      content: content.trim(),
      sourceType: fileName ? 'uploaded' : 'pasted',
      fileName,
      createdAt: new Date().toISOString().split('T')[0],
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setSelectedNoteId(id);
    setTitle('');
    setContent('');
    setTags('');
    setFileName(undefined);
    setOpenAdd(false);
    toast.success('Note chunked and indexed for RAG retrieval.');
  };

  const totalChunks = notes.reduce((acc, n) => acc + n.chunkCount, 0);

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
            07 / RAG Knowledge Base
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
            Notes &amp; Retrieval
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {notes.length} note{notes.length === 1 ? '' : 's'} · {totalChunks} searchable chunks ·
            Hybrid BM25 + Cosine scoring (chunk size {aiSettings.chunkSize} chars).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer inline-flex items-center gap-2 h-10 px-4 rounded-md border border-border bg-card text-sm font-semibold hover:bg-accent transition-colors">
            <Upload className="w-4 h-4" />
            Upload .pdf / .md / .txt
            <input type="file" accept=".pdf,.txt,.md,.markdown,.csv" onChange={handleFileUpload} className="sr-only" />
          </label>
          <Button variant="primary" onClick={() => setOpenAdd(true)}>
            <Plus className="w-4 h-4" />
            Paste Note
          </Button>
        </div>
      </header>

      {/* Live RAG Retrieval Sandbox */}
      <Card className="border-sage/35 bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="w-4 h-4 text-sage" />
                Retrieval Sandbox
              </CardTitle>
              <CardDescription>
                Inspect exact note chunks retrieved before the LLM synthesizes an answer.
              </CardDescription>
            </div>
            <Badge variant="success">Top-K = {aiSettings.ragTopK}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Test a RAG query against your notes…"
              aria-label="Test RAG retrieval query"
              className="flex-1 h-10 bg-background border border-border rounded-md px-3 text-sm"
            />
            <Button
              variant="sage"
              onClick={() => navigate('/assistant', { state: { prefill: query } })}
            >
              <MessageSquareText className="w-4 h-4" />
              Send to Assistant
            </Button>
          </div>

          {retrievalResults.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              No chunks scored above threshold for this query. Try another term or add notes.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {retrievalResults.map((hit, idx) => (
                <div
                  key={`${hit.noteId}-${hit.chunkIndex}-${idx}`}
                  className="rounded-md bg-background border border-border p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-sage truncate">
                      #{idx + 1} · {hit.noteTitle} · §{hit.chunkIndex}
                    </span>
                    <Badge variant="success" className="tabular-nums shrink-0">
                      {Math.round(hit.score * 100)}% match
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{hit.excerpt}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notes Shelf + Chunk Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Indexed Documents</h2>
            <select
              aria-label="Filter notes by course"
              value={filterSubj}
              onChange={(e) => setFilterSubj(e.target.value)}
              className="h-8 px-2.5 bg-card border border-border rounded-md text-xs"
            >
              <option value="all">All courses</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            {visibleNotes.map((note) => {
              const subj = subjects.find((s) => s.id === note.subjectId);
              const active = selectedNote?.id === note.id;
              return (
                <div
                  key={note.id}
                  onClick={() => setSelectedNoteId(note.id)}
                  className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                    active
                      ? 'bg-card border-primary shadow-paper'
                      : 'bg-card/60 border-border hover:border-foreground/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {subj && (
                          <Badge variant="outline" className="text-[10px]">
                            {subj.code}
                          </Badge>
                        )}
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {note.chunkCount} chunks
                        </span>
                      </div>
                      <h3 className="font-serif text-base font-semibold leading-snug">
                        {note.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${note.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNote(note.id);
                        toast.success('Note removed from RAG index');
                      }}
                      className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-2">{note.content}</p>
                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {note.tags.map((tg) => (
                        <span
                          key={tg}
                          className="font-mono text-[9px] px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground"
                        >
                          #{tg}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {visibleNotes.length === 0 && (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No notes in this course yet. Paste or upload a file to index it.
              </div>
            )}
          </div>
        </div>

        {/* Chunk Preview */}
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border/70 pb-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  {selectedNote ? selectedNote.title : 'Select a note'}
                </CardTitle>
                <CardDescription className="mt-1">
                  {selectedNote
                    ? `Chunked into ${chunks.length} overlapping passage(s) for embedding & citation.`
                    : 'Choose a document on the left to inspect its indexed chunks.'}
                </CardDescription>
              </div>
              {selectedNote && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/quiz', { state: { subjectId: selectedNote.subjectId, noteId: selectedNote.id } })}
                >
                  Generate Quiz
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3 max-h-[540px] overflow-y-auto ruled-paper">
            {chunks.map((chunk, i) => (
              <div
                key={i}
                className="rounded-md bg-card border border-border p-4 shadow-paper space-y-2"
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1.5 text-primary font-semibold">
                    <Layers className="w-3 h-3" /> CHUNK §{i + 1}
                  </span>
                  <span>{chunk.length} chars</span>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                  {chunk}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Index Study Note</DialogTitle>
            <DialogDescription>
              Notes are split into overlapping chunks for hybrid RAG retrieval and quiz generation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="note-title" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Note Title
                </label>
                <input
                  id="note-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Computer Networks — TCP Flow Control"
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="note-subj" className="font-mono text-[11px] uppercase text-muted-foreground">
                  Course
                </label>
                <select
                  id="note-subj"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="note-tags" className="font-mono text-[11px] uppercase text-muted-foreground">
                Tags (comma-separated)
              </label>
              <input
                id="note-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="TCP, Sliding Window, Unit 4"
                className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="note-body" className="font-mono text-[11px] uppercase text-muted-foreground">
                Content
              </label>
              <textarea
                id="note-body"
                required
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste your lecture summary, textbook excerpt, or key definitions (Term: Explanation)…"
                className="w-full bg-background border border-border rounded-md p-3 text-sm leading-relaxed font-sans"
              />
              {content.trim() && (
                <p className="font-mono text-[10px] text-muted-foreground">
                  Estimated index: {chunkText(content, aiSettings.chunkSize, 80).length} chunk(s)
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Chunk &amp; Index Note
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
