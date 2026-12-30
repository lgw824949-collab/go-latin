"use client";

import { useId, useState, type ReactNode } from "react";

export default function MobileFold({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  if (!children) return <h2>{title}</h2>;
  return <>
    <h2 className="fold-heading">
      <span>{title}</span>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {title}<span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
    </h2>
    <div id={id} className="fold-content" data-open={open}>{children}</div>
  </>;
}
