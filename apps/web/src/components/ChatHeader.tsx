interface ChatHeaderProps {
  title: string;
  subtitle?: string;
}

export default function ChatHeader({ title, subtitle }: ChatHeaderProps) {
  return (
    <header>
      <h1>{title}</h1>
      <p>{subtitle ?? "Monorepo + Node.js + React"}</p>
    </header>
  );
}
