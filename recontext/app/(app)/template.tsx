// Re-mounts on every navigation inside the app, so each screen fades in instead of popping.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade flex min-h-0 flex-1 flex-col">{children}</div>;
}
