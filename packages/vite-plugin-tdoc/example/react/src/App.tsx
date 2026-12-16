import Guide, { meta } from '@shared/guide.md';

export default function App() {
  return (
    <main>
      <p>
        <span className="badge">React example</span>
      </p>
      <h1>@tdesign/vite-plugin-tdoc</h1>
      <p>
        Document title from frontmatter: <strong>{meta.title}</strong>
      </p>
      <Guide />
    </main>
  );
}
