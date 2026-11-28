import type { Metadata } from "next";
import { Legal } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <Legal
      title="Privacy"
      updated="November 28, 2026"
      intro={
        <p>
          Jot is open source and anyone can run it. This page describes what the software keeps and
          where it sends it. Whoever runs the copy you use decides how long backups are kept and who
          can reach them.
        </p>
      }
      sections={[
        {
          id: "stores",
          title: "What Jot stores",
          body: (
            <ul>
              <li>Your account: email, username, name, bio and photo.</li>
              <li>Your password is stored as a bcrypt hash, not as plain text.</li>
              <li>
                Your drafts and published editions. Drafts require your account unless you enable a
                draft-sharing link.
              </li>
              <li>Likes, bookmarks and comments you leave on pages.</li>
              <li>
                The email address you give when you subscribe to a writer, and the readers each
                writer has blocked from commenting.
              </li>
              <li>Images you upload, and a custom domain if you add one.</li>
            </ul>
          ),
        },
        {
          id: "public",
          title: "What is public",
          body: (
            <p>
              Published pages, your profile and your comments are public. Unlisted pages are hidden
              from discover, but anyone with the link can read them. Uploaded images live at public,
              hard-to-guess addresses, even when they sit in a draft, so don&apos;t upload anything
              sensitive.
            </p>
          ),
        },
        {
          id: "views",
          title: "Counting reads",
          body: (
            <>
              <p>
                Jot deduplicates page reads daily; this is an approximate count, not a count of
                unique people. For a signed-out reader, Jot keys the read to an HMAC-SHA256 of the
                network address (an IPv6 address is cut to its /64), made with a server secret and
                the date, so the key changes daily. Raw addresses are not stored in the read-count
                records. Hosting providers may separately process network addresses in their logs.
                For a signed-in reader the read is keyed to the account instead.
              </p>
              <p>
                Scheduled cleanup removes read-count keys older than the previous day. Writers only
                ever see a total per page. The application does not include advertising trackers.
              </p>
            </>
          ),
        },
        {
          id: "email",
          title: "Subscriptions and email",
          body: (
            <>
              <p>
                When you subscribe to a writer, Jot emails you a link to confirm. Once you confirm,
                that writer can see your address in their subscriber list and download it. When they
                publish with email on, the full page goes to your inbox, not just a link.
              </p>
              <p>
                Subscription emails include an unsubscribe link. After you unsubscribe the address
                stays on record as unsubscribed, leaves the writer&apos;s list, and gets nothing
                more unless you subscribe and confirm again. Sent email requests, which hold your
                address and your links, become eligible for scheduled deletion 30 days after
                completion or failure.
              </p>
            </>
          ),
        },
        {
          id: "comments",
          title: "Comments and blocking",
          body: (
            <p>
              A writer can block a reader from commenting on their pages. While blocked, that
              reader&apos;s existing comments on the writer&apos;s pages are hidden, not deleted,
              and they show again if the writer unblocks them. The writer can also delete any
              comment on their pages, and you can delete your own.
            </p>
          ),
        },
        {
          id: "domains",
          title: "Custom domains",
          body: (
            <p>
              If this copy of Jot offers custom domains and you add one, the server looks up its DNS
              records to check that you own it. A verified domain is public: it points readers to
              your pages, and with the setup Jot ships, the server gets a TLS certificate for it
              from a certificate authority, which records the name in public certificate logs.
              Readers on your domain are signed out of Jot.
            </p>
          ),
        },
        {
          id: "browser",
          title: "Cookies and your browser",
          body: (
            <p>
              Jot uses a session cookie to keep you signed in. The editor keeps a local copy of
              unsaved writing in your browser so a dropped connection doesn&apos;t lose it, and a
              writing assistance request in progress stays in that tab until you close it.
            </p>
          ),
        },
        {
          id: "services",
          title: "Services Jot talks to",
          body: (
            <ul>
              <li>
                An email provider (Resend), if email is turned on, to send confirmations and new
                pages.
              </li>
              <li>
                OpenAI processes writing-assistance requests when you use that feature. Requests may
                include your prompt, page text, title, subtitle, attached context and conversation
                history. Completed or failed requests become eligible for local cleanup after one
                day. This does not control the provider&apos;s retention.
              </li>
              <li>Fontshare, which serves the typeface this site uses to your browser.</li>
            </ul>
          ),
        },
        {
          id: "leaving",
          title: "Taking your writing and leaving",
          body: (
            <>
              <p>
                From settings you can download everything you wrote as a zip of Markdown files, one
                per page, with drafts and live copies. You can also download your subscriber list as
                a CSV.
              </p>
              <p>
                You can unpublish or delete any page. Deleting your account, also in settings, asks
                for your password and then removes your account, pages, editions, comments, likes,
                bookmarks, subscribers, custom domain and sessions, then deletes your uploaded
                files. It can&apos;t be undone. Copies already sent by email can&apos;t be called
                back, and backups follow whoever runs this copy of Jot.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
