import { MissingPage } from "@/components/site/missing-page";
import "./(site)/site.css";

export default function NotFound() {
  return (
    <main id="main-content" className="site-error" tabIndex={-1}>
      <MissingPage />
    </main>
  );
}
