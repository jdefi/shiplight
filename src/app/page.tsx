export default function HomePage() {
  return (
    <main id="main-content" className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Your year, still glowing.</p>
        <h1>The light you left behind.</h1>
        <p className="lede">
          Shiplight turns a year of public GitHub activity into a grounded, personal story of what
          you built and kept moving.
        </p>
        <form className="recap-form" action="/api/recaps" method="post">
          <label htmlFor="githubLogin">GitHub username</label>
          <div className="input-row">
            <input
              id="githubLogin"
              name="githubLogin"
              type="text"
              placeholder="octocat"
              autoComplete="username"
              pattern="[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?"
              required
            />
            <button type="submit" disabled title="Generation arrives in the next phase">
              Create my recap
            </button>
          </div>
          <p className="form-note">Recap generation is being connected in the next build phase.</p>
        </form>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <div className="beacon">
          <span />
        </div>
        <div className="visual-caption">2026 / your signal</div>
      </div>
    </main>
  );
}
