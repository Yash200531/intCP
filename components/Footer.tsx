export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-canvas-parchment border-t border-divider-soft">
      <div className="mx-auto flex max-w-container flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <p className="text-xs text-ink-muted-80">
          <span className="font-semibold text-ink">
            <span>int</span>
            <span className="text-primary">CP</span>
          </span>
          &nbsp; Built with curiosity and consistency. &copy; {currentYear} intCP
        </p>
        <ul className="flex items-center gap-6">
          <li>
            <a
              href="https://github.com/Yash200531"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Yash on GitHub"
              className="text-xs text-ink-muted-80 transition-colors hover:text-primary"
            >
              GitHub
            </a>
          </li>
          <li>
            <a
              href="https://www.linkedin.com/in/yashy31"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Yash on LinkedIn"
              className="text-xs text-ink-muted-80 transition-colors hover:text-primary"
            >
              LinkedIn
            </a>
          </li>
          <li>
            <a
              href="mailto:yashsendit@gmail.com"
              aria-label="Email Yash"
              className="text-xs text-ink-muted-80 transition-colors hover:text-primary"
            >
              Email
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
