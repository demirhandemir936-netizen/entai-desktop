import { useEffect, useMemo, useState, type JSX } from "react";
import { PanelLeft, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ResultCard } from "@/components/result/result-card";
import { HistorySidebar } from "@/components/history/history-sidebar";
import { clearHistory, loadHistory, saveHistoryItem } from "@/lib/history";
import { getPrivacyWarning, validateQuery } from "@/lib/query";
import { searchFreeSources } from "@/services/search";
import {
  HistoryItem,
  RequestStatus,
  ResearchDepth,
  SearchResult
} from "@/types/search";

const STARTER_PROMPTS = ["tinnitus", "vertigo", "otitis media"];

type DisplayState =
  | { type: "empty" }
  | { type: "warning"; message: string }
  | { type: "loading"; query: string }
  | { type: "error"; query: string; message: string }
  | { type: "result"; item: HistoryItem };

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function EmptyState({
  onPromptSelect
}: {
  onPromptSelect: (prompt: string) => void;
}): JSX.Element {
  return (
    <div className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-[var(--panel-soft)] text-[var(--accent)]">
        <Sparkles className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
        ENTAI Desktop
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted-foreground)]">
        A simple local-first educational desktop app. Safe search history is stored
        in the Tauri app data directory, and sensitive queries are rejected before
        search and before persistence. Expanded research combines general, patient,
        and academic free sources when available.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {STARTER_PROMPTS.map((prompt) => (
          <Button
            key={prompt}
            variant="secondary"
            onClick={() => onPromptSelect(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>
    </div>
  );
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function buildHistoryItem(query: string, result: SearchResult): HistoryItem {
  return {
    id: createId(),
    timestamp: new Date().toISOString(),
    query,
    result
  };
}

function sortHistoryItems(items: HistoryItem[]): HistoryItem[] {
  return [...items].sort(
    (left, right) =>
      new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime()
  );
}

export default function App(): JSX.Element {
  const [draft, setDraft] = useState("");
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [displayState, setDisplayState] = useState<DisplayState>({ type: "empty" });
  const [requestStatus, setRequestStatus] = useState<RequestStatus>("idle");
  const [researchDepth, setResearchDepth] = useState<ResearchDepth>("expanded");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function hydrateHistory(): Promise<void> {
      try {
        const items = sortHistoryItems(await loadHistory());

        if (cancelled) {
          return;
        }

        setHistoryItems(items);

        if (items.length > 0) {
          setSelectedHistoryId(items[0].id);
          setDisplayState({ type: "result", item: items[0] });
        }
      } catch {
        if (!cancelled) {
          setDisplayState({
            type: "error",
            query: "",
            message: "Failed to load saved history."
          });
        }
      }
    }

    void hydrateHistory();

    return () => {
      cancelled = true;
    };
  }, []);

  const sortedHistoryItems = useMemo(
    () => sortHistoryItems(historyItems),
    [historyItems]
  );

  async function handleClearHistory(): Promise<void> {
    await clearHistory();
    setHistoryItems([]);
    setSelectedHistoryId(null);
    setDisplayState({ type: "empty" });
  }

  function handleSelectHistory(id: string): void {
    const item = sortedHistoryItems.find((candidate) => candidate.id === id);

    if (!item) {
      return;
    }

    setSelectedHistoryId(id);
    setDisplayState({ type: "result", item });
  }

  function handleNewSearch(): void {
    setSelectedHistoryId(null);
    setDisplayState({ type: "empty" });
    setDraft("");
  }

  async function handleSubmit(rawInput: string): Promise<void> {
    if (requestStatus === "loading") {
      return;
    }

    let payload;

    try {
      payload = validateQuery(rawInput);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid query provided.";

      setRequestStatus("error");
      setDisplayState({
        type: "error",
        query: rawInput.trim(),
        message
      });
      return;
    }

    const warning = getPrivacyWarning(payload.originalQuery);

    if (warning) {
      setRequestStatus("error");
      setDisplayState({
        type: "warning",
        message: warning
      });
      return;
    }

    setRequestStatus("loading");
    setDisplayState({
      type: "loading",
      query: payload.originalQuery
    });

    try {
      const result = await searchFreeSources(payload.normalizedQuery, researchDepth);
      const historyItem = buildHistoryItem(payload.normalizedQuery, result);

      await saveHistoryItem(historyItem);

      const nextHistory = sortHistoryItems([historyItem, ...historyItems]);
      setHistoryItems(nextHistory);
      setSelectedHistoryId(historyItem.id);
      setDisplayState({
        type: "result",
        item: historyItem
      });
      setRequestStatus("success");
      setDraft("");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Search failed unexpectedly.";

      setRequestStatus("error");
      setDisplayState({
        type: "error",
        query: payload.originalQuery,
        message
      });
    }
  }

  function renderMainContent(): JSX.Element {
    if (displayState.type === "empty") {
      return <EmptyState onPromptSelect={(prompt) => setDraft(prompt)} />;
    }

    if (displayState.type === "warning") {
      return (
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
          <Card className="max-w-3xl p-4 text-sm leading-6 text-amber-100">
            <div className="font-medium text-amber-200">Privacy protection</div>
            <p className="mt-2 text-amber-50/90">{displayState.message}</p>
          </Card>
        </div>
      );
    }

    if (displayState.type === "error") {
      return (
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
          {displayState.query ? (
            <div className="flex justify-end">
              <div className="max-w-2xl rounded-3xl bg-[var(--accent)] px-5 py-4 text-sm leading-6 text-[var(--accent-foreground)]">
                {displayState.query}
              </div>
            </div>
          ) : null}
          <Card className="max-w-3xl p-4 text-sm text-[var(--foreground)]">
            {displayState.message}
          </Card>
        </div>
      );
    }

    if (displayState.type === "loading") {
      return (
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
          <div className="flex justify-end">
            <div className="max-w-2xl rounded-3xl bg-[var(--accent)] px-5 py-4 text-sm leading-6 text-[var(--accent-foreground)]">
              {displayState.query}
            </div>
          </div>
          <Card className="max-w-3xl p-5">
            <div className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
              <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)]" />
              ENTAI is searching trusted sources...
            </div>
          </Card>
        </div>
      );
    }

    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
        <div className="flex justify-end">
          <div className="max-w-2xl rounded-3xl bg-[var(--accent)] px-5 py-4 text-sm leading-6 text-[var(--accent-foreground)]">
            {displayState.item.query}
            <div className="mt-2 text-[11px] text-[var(--accent-foreground)]/70">
              {formatTime(displayState.item.timestamp)}
            </div>
          </div>
        </div>
        <div className="flex justify-start">
          <ResultCard result={displayState.item.result} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <HistorySidebar
        activeHistoryId={selectedHistoryId}
        historyItems={sortedHistoryItems}
        isOpen={sidebarOpen}
        onClearHistory={() => void handleClearHistory()}
        onClose={() => setSidebarOpen(false)}
        onNewSearch={handleNewSearch}
        onSelectHistory={handleSelectHistory}
      />

      <main className="relative flex min-h-screen flex-1 flex-col">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(131,197,190,0.18),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(250,188,63,0.14),transparent_30%)]" />
        <header className="relative z-10 flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-3">
            {!sidebarOpen ? (
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
                <PanelLeft className="h-4 w-4" />
              </Button>
            ) : null}
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
                Local-first desktop app
              </div>
              <div className="text-lg font-semibold">ENTAI Desktop</div>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-xs text-[var(--muted-foreground)] md:flex">
            <Search className="h-3.5 w-3.5" />
            Trusted-source lookup
          </div>
        </header>

        <section className="relative z-10 flex flex-1 flex-col">
          {renderMainContent()}

          <div className="relative z-10 border-t border-[var(--border)] px-4 py-4">
            <div className="mx-auto max-w-4xl">
              <Card className="bg-[var(--composer)] p-3">
                <Textarea
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      requestStatus !== "loading"
                    ) {
                      event.preventDefault();
                      void handleSubmit(draft);
                    }
                  }}
                  placeholder="Ask a general educational question..."
                  value={draft}
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      className="text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]"
                      htmlFor="research-depth"
                    >
                      Research depth
                    </label>
                    <select
                      className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-sm text-[var(--foreground)] outline-none"
                      id="research-depth"
                      onChange={(event) =>
                        setResearchDepth(event.target.value as ResearchDepth)
                      }
                      value={researchDepth}
                    >
                      <option value="basic">Basic</option>
                      <option value="expanded">Expanded</option>
                    </select>
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Unsafe patient-like text is rejected before search and before persistence.
                  </div>
                  <Button
                    disabled={requestStatus === "loading"}
                    onClick={() => void handleSubmit(draft)}
                  >
                    {requestStatus === "loading" ? "Searching..." : "Send"}
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
