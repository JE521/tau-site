import { PageHeader } from "@/components/PageHeader";
import { GuestbookClient } from "@/components/GuestbookClient";

export const metadata = { title: "/guestbook — τ" };

/* The page shell is static. The form + entry list are a Client Component
 * that fetches at runtime from the guestbook-api service. */
export default function Guestbook() {
  return (
    <>
      <PageHeader
        path="~/guestbook"
        title="sign the guestbook."
        blurb="leave a note. i'll see it. probably."
      />
      <GuestbookClient />
    </>
  );
}
