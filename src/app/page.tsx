export default function HomePage() {
  const currentYear = new Date().getUTCFullYear();
  return (
    <main id="main-content" className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Your year, still glowing.</p>
        <h1>The light you left behind.</h1>
        <p className="lede">
          Shiplight turns a year of public GitHub activity into a grounded, personal story of what
          you built and kept moving.
        </p>
        <form className="recap-form" action="/generate" method="get">
          <div className="form-fields">
            <label htmlFor="githubLogin">GitHub username</label>
            <input
              id="githubLogin"
              name="login"
              type="text"
              placeholder="octocat"
              autoComplete="username"
              pattern="[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?"
              required
            />
            <label htmlFor="year">Year</label>
            <input
              id="year"
              name="year"
              type="number"
              min="2008"
              max="2100"
              value={currentYear}
              required
            />
          </div>
          <div className="input-row">
            <button type="submit">Create my recap</button>
          </div>
          <p className="form-note">Public activity only. No account or payment required.</p>
        </form>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <div className="beacon">
          <span />
        </div>
        <div className="visual-caption">{currentYear} / your signal</div>
      </div>
    </main>
  );
}
