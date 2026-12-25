import { Send, Loader2 } from 'lucide-react';

export default function ChatInput({ value, sending = false, onChange, onSend }) {
  return (
    <div className="mt-3 flex items-center gap-2">
      <input
        className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition-colors"
        placeholder="Type a message…"
        value={value}
        onChange={onChange}
        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && onSend()}
      />
      <button
        onClick={onSend}
        disabled={sending || !value.trim()}
        aria-label="Send message"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 transition-colors"
      >
        {sending
          ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          : <Send className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
