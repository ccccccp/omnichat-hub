interface ChatComposerProps {
  input: string;
  pending: boolean;
  canSend: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}

export default function ChatComposer({ input, pending, canSend, onChange, onSend }: ChatComposerProps) {
  return (
    <footer className="composer">
      <textarea
        rows={3}
        placeholder="输入你的问题，支持 Markdown..."
        value={input}
        onChange={(e) => onChange(e.target.value)}
      />
      <button disabled={!canSend} onClick={onSend}>
        {pending ? "生成中..." : "发送"}
      </button>
    </footer>
  );
}
