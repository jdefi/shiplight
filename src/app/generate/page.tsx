import Link from "next/link";
import { GenerateClient } from "./GenerateClient";

export const dynamic = "force-dynamic";

export default async function GeneratePage({
  searchParams,
}: {
  searchParams: Promise<{ login?: string; year?: string }>;
}) {
  const params = await searchParams;
  const login = (params.login ?? "").trim();
  const year = Number.parseInt(params.year ?? String(new Date().getUTCFullYear()), 10);
  if (
    !/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(login) ||
    !Number.isInteger(year) ||
    year < 2008 ||
    year > 2100
  ) {
    return (
      <main id="main-content" className="generate">
        <p className="eyebrow">Signal interrupted</p>
        <h1>That request could not be read</h1>
        <p className="lede">Check the GitHub username and try again.</p>
        <p>
          <Link className="quiet-link" href="/">
            Start over
          </Link>
        </p>
      </main>
    );
  }
  return <GenerateClient login={login} year={year} />;
}
