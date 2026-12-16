"use client";
// Signup: a sand page framed by the desi collage (left, right and bottom pieces), the Anti Nazar matchbox
// hanging top-right and the "कमल" lighter as a watermark behind the form. The details step (a long form)
// switches to the tall left strip so the form has room. Steps and form logic are unchanged.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { serif } from "@/components/indie";
import HangingNazar from "@/components/HangingNazar";
import { Fare } from "../auth-shell";
import styles from "./signup.module.css";
import EnterEmail from "./EnterEmail";
import VerifyOtp from "./VerifyOtp";
import SignupForm from "./SignupForm";

type Step = 1 | 2 | 3;

const STEP_LABELS = ["Email", "Verify OTP", "Your Details"];

export default function SignupPage() {
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [loginHref, setLoginHref] = useState("/auth/login"); // keeps ?next= so "Sign in" also returns them to their event
  useEffect(() => { if (location.search.includes("next=")) setLoginHref(`/auth/login${location.search}`); }, []);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (step === 3) heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);

  const handleEmailNext = (submittedEmail: string, internal: boolean) => {
    setEmail(submittedEmail);
    setIsInternal(internal);
    setStep(2);
  };

  return (
    <div className={styles.registration} data-details={step === 3}>
      <div className={styles.artboard}>
        <HangingNazar fixed={step === 3} />
        <div className={styles.artwork}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {["left", "right", "bottom"].map((side) => <img key={side} className={styles.landscape} src={`/images/registration-frame/${side}.webp`} width={2560} height={1440} alt="" />)}
        </div>
        {step === 3 && (
          <>
            <div className={styles.detailsWatermark} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/registration-frame/lighter.webp" width={1030} height={1526} alt="" />
            </div>
            <div className={styles.detailsFrame} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.detailsLeft} src="/images/registration-frame/registration-left.webp" width={982} height={2000} alt="" />
            </div>
          </>
        )}
        <section className={styles.content}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {step !== 3 && <img className={styles.watermark} src="/images/registration-frame/lighter.webp" width={1030} height={1526} alt="" />}
          <header>
            <p className={styles.tag}>Join the riot</p>
            <h1 ref={heading} tabIndex={-1} className={serif.className}>Create Account</h1>
            <p>Join Techno-aiMBiAtion 2027</p>
            <ol className={styles.steps} aria-label="Registration progress">
              {STEP_LABELS.map((label, index) => (
                <li key={label} aria-current={index === step - 1 ? "step" : undefined} data-done={index < step - 1}>
                  <span>{index < step - 1 ? "✓" : index + 1}</span>{label}
                </li>
              ))}
            </ol>
          </header>
          <div key={step} className={styles.step}>
            {step === 1 && <EnterEmail onNext={handleEmailNext} />}
            {step === 2 && (
              <VerifyOtp
                email={email}
                onNext={() => setStep(3)}
                onBack={() => setStep(1)}
              />
            )}
            {step === 3 && <SignupForm email={email} isInternal={isInternal} />}

            {step === 1 && (
              <>
                <p className="mt-4 text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link href={loginHref} className="font-bold text-[#a1001a] underline underline-offset-4 hover:text-[#ff6a00]">
                    Sign in
                  </Link>
                </p>
                <div className={styles.fare}><Fare /></div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
