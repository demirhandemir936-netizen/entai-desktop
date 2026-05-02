import { Trash2, MessageSquarePlus, PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HistoryItem } from "@/types/search";

interface HistorySidebarProps {
  activeHistoryId: string | null;
  historyItems: HistoryItem[];
  isOpen: boolean;
  onClearHistory: () => void;
  onClose: () => void;
  onNewSearch: () => void;
  onSelectHistory: (id: string) => void;
}

export function HistorySidebar({
  activeHistoryId,
  historyItems,
  isOpen,
  onClearHistory,
  onClose,
  onNewSearch,
  onSelectHistory
}: HistorySidebarProps): React.JSX.Element {
  return (
    <aside
      className={cn(
        "border-r border-[var(--border)] bg-[var(--sidebar)] transition-all duration-300",
        isOpen ? "w-80 p-4" : "w-0 overflow-hidden p-0"
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            ENTAI
          </div>
          <div className="mt-1 text-lg font-semibold">Desktop history</div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <PanelLeft className="h-4 w-4" />
        </Button>
      </div>

      <Button className="mt-5 w-full justify-start gap-2" onClick={onNewSearch}>
        <MessageSquarePlus className="h-4 w-4" />
        New search
      </Button>

      <Button
        className="mt-2 w-full justify-start gap-2"
        variant="secondary"
        onClick={onClearHistory}
      >
        <Trash2 className="h-4 w-4" />
        Clear history
      </Button>

      <div className="mt-5 space-y-2">
        {historyItems.map((item) => (
          <button
            key={item.id}
            className={cn(
              "w-full rounded-2xl border px-4 py-3 text-left transition-colors",
              item.id === activeHistoryId
                ? "border-[var(--border-strong)] bg-[var(--panel)]"
                : "border-transparent bg-transparent hover:bg-[var(--panel-soft)]"
            )}
            onClick={() => onSelectHistory(item.id)}
          >
            <div className="truncate text-sm font-medium">{item.query}</div>
            <div className="mt-1 text-xs text-[var(--muted-foreground)]">
              {new Date(item.timestamp).toLocaleString()}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
