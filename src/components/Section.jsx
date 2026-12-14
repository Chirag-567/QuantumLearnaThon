export default function Section({ id, num, kicker, title, lede, accent = 'neutral', children }) {
  return (
    <section id={id} className={`section accent-${accent}`}>
      <header className="section-head">
        <div className="kicker"><span className="num">{num}</span>{kicker}</div>
        <h2>{title}</h2>
        {lede && <p className="lede">{lede}</p>}
      </header>
      {children}
    </section>
  );
}
