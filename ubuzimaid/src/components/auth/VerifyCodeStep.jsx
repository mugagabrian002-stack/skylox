import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MailCheck, RotateCcw, ShieldCheck } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { AuthError, SubmitButton } from "@/components/auth/parts";

const RESEND_SECONDS = 30;

// The code step of the sign-up flow: where the code went, the six boxes, and a
// resend that waits a moment so the same inbox is not hammered.
export default function VerifyCodeStep({
  email,
  code,
  onCodeChange,
  onSubmit,
  onResend,
  onChangeEmail,
  busy,
  error
}) {
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const sent = useRef("");
  const inFlight = useRef(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  // One submit at a time, whichever way it was started.
  const submit = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    Promise.resolve(onSubmit()).finally(() => {
      inFlight.current = false;
    });
  };

  // A complete code is submitted on its own, the way a native app does it.
  useEffect(() => {
    if (code.length !== 6 || busy || sent.current === code) return;
    sent.current = code;
    submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, busy]);

  const resend = async () => {
    await onResend();
    sent.current = "";
    setSeconds(RESEND_SECONDS);
  };

  return (
    <div>
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/40 px-3.5 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <MailCheck className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Code sent to
          </p>
          <p className="truncate text-sm font-semibold">{email}</p>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="mt-5"
      >
        <AuthError>{error}</AuthError>

        <div className="flex justify-center">
          <InputOTP
            maxLength={6}
            value={code}
            onChange={onCodeChange}
            autoFocus
            autoComplete="one-time-code"
            containerClassName="justify-center"
          >
            <InputOTPGroup className="gap-1.5 sm:gap-2">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className="h-12 w-9 rounded-xl border border-input bg-muted/40 text-base font-semibold shadow-sm first:rounded-xl first:border-l last:rounded-xl sm:h-14 sm:w-11 sm:text-lg"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <SubmitButton
          busy={busy}
          busyLabel="Verifying…"
          disabled={busy || code.length < 6}
          className="mt-5 h-12 w-full font-medium"
        >
          Verify
        </SubmitButton>
      </form>

      <div className="mt-5 flex items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={resend}
          disabled={seconds > 0 || busy}
          className="inline-flex items-center gap-1.5 font-medium text-primary transition-colors hover:text-primary/80 disabled:text-muted-foreground disabled:hover:text-muted-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
        </button>
        <button
          type="button"
          onClick={onChangeEmail}
          disabled={busy}
          className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Change email
        </button>
      </div>

      <p className="mt-5 flex items-start gap-2 rounded-xl bg-muted/40 px-3 py-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        Never share this code. Ubuzima ID staff will never ask you for it.
      </p>
    </div>
  );
}