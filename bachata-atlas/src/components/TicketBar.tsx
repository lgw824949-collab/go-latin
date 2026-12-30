"use client";

import { useEffect, useState } from "react";

type Props = { href: string; label: string; name?: string; price?: string; dates: string };

export default function TicketBar({ href, label, name, price, dates }: Props) {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const actions = document.querySelector(".festival-actions");
    const primary = actions?.querySelector(".guide-ticket")
      ?? actions?.querySelector('.event-source a[href^="/go/"]')
      ?? actions?.querySelector("[data-ticket-link]");
    if (!primary) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), {
      rootMargin: "-60px 0px 0px",
    });
    observer.observe(primary);
    return () => observer.disconnect();
  }, [href]);

  return (
    <div className="ticket-bar" data-hidden={hidden}>
      <div>
        {name && <span>{name}</span>}
        <strong data-price={Boolean(price)}>{price || dates}</strong>
      </div>
      <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
    </div>
  );
}
