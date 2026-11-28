import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/legal";
import { docLinks } from "@/lib/site";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <Legal
      title="Terms"
      updated="November 28, 2026"
      intro={<p>By using Jot, you agree to these terms.</p>}
      sections={[
        {
          id: "yours",
          title: "Your writing stays yours",
          body: (
            <p>
              You retain ownership of your content. Using Jot allows the service to store and
              process it to provide the features you use. Publishing allows Jot to show it to
              readers and, when you choose, email the full page to your subscribers. You can
              download everything you wrote from settings at any time.
            </p>
          ),
        },
        {
          id: "on-you",
          title: "Content responsibilities",
          body: (
            <p>
              Don&apos;t publish anything illegal, anything that harasses people, or anything that
              isn&apos;t yours to share. Pages and comments that break this can be removed, and
              accounts that keep doing it can be closed.
            </p>
          ),
        },
        {
          id: "comments",
          title: "Comments on your pages",
          body: (
            <p>
              You can turn comments off on any page, delete any comment on your pages, and block a
              reader from commenting on all of them. Blocking hides their comments on your pages
              until you unblock them.
            </p>
          ),
        },
        {
          id: "email",
          title: "Email to subscribers",
          body: (
            <p>
              Jot only sends your pages to readers who confirmed their subscription, and every email
              has an unsubscribe link. Use your subscriber list for your pages and nothing else.
            </p>
          ),
        },
        {
          id: "domains",
          title: "Custom domains",
          body: (
            <p>
              Only add a domain you own or are allowed to use. The TXT record proves it; remove the
              domain in settings if that changes.
            </p>
          ),
        },
        {
          id: "unlisted",
          title: "Unlisted is not private",
          body: (
            <p>
              An unlisted page stays out of discover, but anyone with its link can read it.
              Draft-sharing links and uploaded images can also be accessible to anyone with their
              link. Do not use these links to share confidential information.
            </p>
          ),
        },
        {
          id: "leaving",
          title: "Leaving",
          body: (
            <p>
              You can delete your account from settings whenever you like. It removes your pages and
              data as described in the <Link href="/privacy">privacy policy</Link>.
            </p>
          ),
        },
        {
          id: "as-is",
          title: "As is",
          body: (
            <p>
              Jot is open source under the <a href={docLinks.license}>MIT license</a>. It comes
              without warranty. Keep your own copy of anything you can&apos;t afford to lose.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes",
          body: <p>If these terms change, the date at the top changes with them.</p>,
        },
      ]}
    />
  );
}
