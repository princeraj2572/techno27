"use client";
// Sign-in and password-reset scene: CSS red fabric, the desi collage in the corners, and a mehendi hand holding
// the "डाइट Coke" can (cut out of the Canva poster); the form sits on the can, with condensation running down it. Optional extras keep what the old
// ticket card showed: a small tag line, numbered steps, a description, and an `aside` (fare or how-it-works)
// shown as a tag beside the can on wide screens and under the scene on phones.
import { useEffect, useRef, type ReactNode } from "react";
import { blockHindi, serif } from "@/components/indie";
import CanCondensation from "./CanCondensation";
import styles from "@/app/(functionality)/auth/login/login.module.css";

export default function CanAuthScene({
  tag, title, subtitle = "Techno-aiMBiAtion 2027", steps, current = 0, description, aside, children,
}: {
  tag?: string;
  title: string;
  subtitle?: string;
  steps?: string[];
  current?: number;
  description?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [title]);
  return (
    <div className={styles.scene}>
      <div className={styles.stage}>
      <div className={styles.artboard}>
        {/* the desi collage, pinned to the corners (behind everything) */}
        {["left", "right", "bottom"].map((side) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={side} className={styles.collage} src={`/images/registration-frame/${side}.webp`} width={2048} height={1152} alt="" decoding="async" />
        ))}
        {/* the can and hand, with the form on the can */}
        <div className={styles.can}>
          <p className={styles.brand} aria-hidden="true"><span className={blockHindi.className}>डाइट</span><span className={serif.className}>Coke</span></p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.art} src="/images/login/can-hand.webp" width={756} height={814} alt="" fetchPriority="high" />
          <CanCondensation />
          <section className={styles.content}>
            {tag && <p className={styles.tag}>Admit one · {tag}</p>}
            <h1 ref={heading} tabIndex={-1} className={serif.className}>{title}</h1>
            <p className={styles.subtitle}>{subtitle}</p>
            {steps && (
              <ol className={styles.recoverySteps} aria-label="Progress">
                {steps.map((s, i) => <li key={s} aria-current={i === current ? "step" : undefined}>{s}</li>)}
              </ol>
            )}
            {description && <p className={styles.helper}>{description}</p>}
            {children}
          </section>
        </div>
        {aside && <aside className={styles.aside}>{aside}</aside>}
      </div>
      </div>
      {/* phones: the same card under the scene (only one of the two is ever displayed) */}
      {aside && <aside className={styles.asideBelow}>{aside}</aside>}
    </div>
  );
}
